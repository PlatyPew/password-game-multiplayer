import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: { origin: "*" },
});

import { loadRules, getAllRules } from "./RuleEngine.js";
import * as RoomManager from "./RoomManager.js";

io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);

    socket.on("create_room", ({ nickname }) => {
        const roomCode = RoomManager.createRoom(nickname);
        const result = RoomManager.joinRoom(roomCode, socket.id, nickname);
        socket.join(roomCode);
        socket.emit("room_created", {
            roomCode,
            players: result.players,
            config: result.config,
        });
    });

    socket.on("join_room", ({ roomCode, nickname }) => {
        const result = RoomManager.joinRoom(roomCode, socket.id, nickname);
        if (result.error) {
            socket.emit("room_error", { message: result.error });
            return;
        }
        socket.join(roomCode);
        socket.emit("room_joined", {
            roomCode: result.code,
            players: result.players,
            config: result.config,
        });
        socket.to(roomCode).emit("player_joined", { players: result.players });
    });

    socket.on("update_config", ({ roomCode, config }) => {
        const result = RoomManager.updateConfig(socket.id, roomCode, config);
        if (result.error) {
            socket.emit("room_error", { message: result.error });
            return;
        }
        io.to(roomCode).emit("config_updated", { config: result.config });
    });

    socket.on("disconnect", () => {
        const result = RoomManager.leaveRoom(socket.id);
        if (result) {
            socket.to(result.roomCode).emit("player_left", { players: result.players });
            if (result.newAdmin !== socket.id) {
                socket.to(result.roomCode).emit("admin_changed", { adminId: result.newAdmin });
            }
        }
        console.log(`Player disconnected: ${socket.id}`);
    });
});

const PORT = 3001;
httpServer.listen(PORT, async () => {
    await loadRules();
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Loaded ${getAllRules().length} rules`);
});
