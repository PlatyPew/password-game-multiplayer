import * as RoomManager from "./RoomManager.js";
import { getRandomRules, validatePassword, allRulesPassed } from "./RuleEngine.js";

const games = new Map();

function getGame(roomCode) {
    return games.get(roomCode);
}

export function startGame(roomCode) {
    const room = RoomManager.getRoom(roomCode);
    if (!room) return { error: "Room not found" };
    if (room.status !== "waiting") return { error: "Game already started" };
    if (room.players.size === 0) return { error: "No players in room" };

    const rules = getRandomRules(room.config.numRounds);
    if (rules.length === 0) return { error: "No rules available" };

    const game = {
        roomCode,
        rules,
        currentRound: 0,
        totalRounds: rules.length,
        timerDuration: room.config.timerDuration * 1000,
        timerEndAt: null,
        timer: null,
        roundEnded: false,
        completions: new Map(),
        roundScores: [],
    };

    games.set(roomCode, game);
    room.status = "playing";

    return { totalRounds: game.totalRounds };
}

function advanceRound(game) {
    game.currentRound++;
    game.completions = new Map();
    game.roundEnded = false;

    if (game.currentRound > game.totalRounds) {
        endGame(game);
        return;
    }

    const now = Date.now();
    game.timerEndAt = now + game.timerDuration;
    game.timer = setTimeout(() => endRound(game), game.timerDuration);

    const currentRule = game.rules[game.currentRound - 1];
    const rulesSoFar = game.rules.slice(0, game.currentRound);

    const rulesData = rulesSoFar.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
    }));

    const io = getIO();
    io.to(game.roomCode).emit("round_start", {
        round: game.currentRound,
        totalRounds: game.totalRounds,
        rule: {
            id: currentRule.id,
            name: currentRule.name,
            description: currentRule.description,
        },
        rules: rulesData,
        timerDurationMs: game.timerDuration,
        timerEndAt: game.timerEndAt,
    });
}

function endRound(game) {
    if (game.roundEnded) return;
    game.roundEnded = true;

    if (game.timer) {
        clearTimeout(game.timer);
        game.timer = null;
    }

    const room = RoomManager.getRoom(game.roomCode);
    if (!room) return;

    const pointsMap = new Map();
    room.players.forEach((player) => {
        pointsMap.set(player.socketId, {
            nickname: player.nickname,
            score: 0,
            position: null,
            timeMs: null,
        });
    });

    const sorted = [...game.completions.entries()].sort((a, b) => a[1].timeMs - b[1].timeMs);

    sorted.forEach(([socketId, completion], index) => {
        const player = room.players.get(socketId);
        const raw = 1000 * (1 - completion.timeMs / game.timerDuration);
        const points = Math.max(0, Math.floor(raw));
        pointsMap.set(socketId, {
            nickname: player.nickname,
            score: points,
            position: index + 1,
            timeMs: completion.timeMs,
        });
    });

    const roundScores = [...pointsMap.entries()].map(([socketId, data]) => ({
        socketId,
        ...data,
    }));

    roundScores.forEach((entry) => {
        const player = room.players.get(entry.socketId);
        if (player) {
            player.score += entry.score;
        }
    });

    game.roundScores.push(roundScores);

    const io = getIO();
    io.to(game.roomCode).emit("round_end", {
        round: game.currentRound,
        scores: roundScores,
    });
}

function endGame(game) {
    const room = RoomManager.getRoom(game.roomCode);
    if (!room) return;

    room.status = "finished";

    const finalScores = [...room.players.values()]
        .map((p) => ({ socketId: p.socketId, nickname: p.nickname, score: p.score }))
        .sort((a, b) => b.score - a.score);

    const io = getIO();
    io.to(game.roomCode).emit("game_end", { scores: finalScores });

    games.delete(game.roomCode);
    RoomManager.deleteRoom(game.roomCode);
}

export function handlePasswordUpdate(roomCode, socketId, password) {
    const room = RoomManager.getRoom(roomCode);
    const game = getGame(roomCode);

    if (!room || !game) return { error: "No active game" };
    if (game.completions.has(socketId)) return { error: "Already completed this round" };

    const rulesSoFar = game.rules.slice(0, game.currentRound);
    const results = validatePassword(password, rulesSoFar);
    const passed = allRulesPassed(results);

    const serializedResults = results.map((r) => ({
        ruleId: r.rule.id,
        name: r.rule.name,
        description: r.rule.description,
        passed: r.passed,
        message: r.message,
    }));

    if (passed) {
        const timeMs = Date.now() - (game.timerEndAt - game.timerDuration);
        game.completions.set(socketId, { timeMs });

        const player = room.players.get(socketId);
        const io = getIO();
        io.to(game.roomCode).emit("player_completed", {
            socketId,
            nickname: player.nickname,
            position: game.completions.size,
            timeMs,
        });
    }

    return { results: serializedResults, allPassed: passed };
}

export function beginFirstRound(roomCode) {
    const game = getGame(roomCode);
    if (!game) return { error: "No active game" };
    advanceRound(game);
    return {};
}

export function nextRound(roomCode) {
    const game = getGame(roomCode);
    if (!game) return { error: "No active game" };

    if (!game.roundEnded) {
        endRound(game);
    }
    advanceRound(game);
    return {};
}

let _io = null;
export function setIO(io) {
    _io = io;
}
function getIO() {
    return _io;
}
