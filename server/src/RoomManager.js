const rooms = new Map();

function generateCode() {
    let code;
    do {
        code = Math.floor(100000 + Math.random() * 900000).toString();
    } while (rooms.has(code));
    return code;
}

export function createRoom(nickname) {
    const code = generateCode();
    const room = {
        code,
        players: new Map(),
        admin: null,
        config: {
            numRounds: 5,
            timerDuration: 30,
        },
        status: "waiting",
    };
    rooms.set(code, room);
    return code;
}

export function joinRoom(code, socketId, nickname) {
    const room = rooms.get(code);
    if (!room) return { error: "Room not found" };
    if (room.status !== "waiting") return { error: "Game already started" };
    if (room.players.size >= 50) return { error: "Room is full" };

    const isAdmin = room.players.size === 0;
    const player = { socketId, nickname, score: 0, isAdmin };
    room.players.set(socketId, player);
    if (isAdmin) room.admin = socketId;

    return {
        player,
        players: getPlayerList(room),
        config: room.config,
        code,
    };
}

export function leaveRoom(socketId) {
    for (const [, room] of rooms) {
        if (room.players.has(socketId)) {
            room.players.delete(socketId);

            if (room.admin === socketId && room.players.size > 0) {
                const firstPlayer = room.players.values().next().value;
                firstPlayer.isAdmin = true;
                room.admin = firstPlayer.socketId;
            }

            if (room.players.size === 0) {
                rooms.delete(room.code);
                return null; // room deleted
            }

            return { roomCode: room.code, players: getPlayerList(room), newAdmin: room.admin };
        }
    }
    return null;
}

export function updateConfig(socketId, code, newConfig) {
    const room = rooms.get(code);
    if (!room) return { error: "Room not found" };
    if (room.admin !== socketId) return { error: "Only the admin can change settings" };
    if (typeof newConfig.numRounds === "number" && newConfig.numRounds > 0) {
        room.config.numRounds = newConfig.numRounds;
    }
    if (typeof newConfig.timerDuration === "number" && newConfig.timerDuration > 0) {
        room.config.timerDuration = newConfig.timerDuration;
    }
    return { config: room.config };
}

export function getRoom(code) {
    return rooms.get(code);
}

export function getRoomBySocket(socketId) {
    for (const [, room] of rooms) {
        if (room.players.has(socketId)) return room;
    }
    return null;
}

export function getPlayerList(room) {
    return [...room.players.values()].map((p) => ({
        socketId: p.socketId,
        nickname: p.nickname,
        score: p.score,
        isAdmin: p.isAdmin,
    }));
}

export function removeSocketId(socketId, room) {
    room.players.delete(socketId);
}

export function deleteRoom(code) {
    rooms.delete(code);
}
