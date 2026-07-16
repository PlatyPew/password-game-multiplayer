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
import * as Game from "./Game.js";
Game.setIO(io);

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

  socket.on("start_game", ({ roomCode }) => {
    const room = RoomManager.getRoom(roomCode);
    if (!room || room.admin !== socket.id) {
      socket.emit("room_error", { message: "Only the admin can start the game" });
      return;
    }
    const result = Game.startGame(roomCode);
    if (result.error) {
      socket.emit("room_error", { message: result.error });
      return;
    }
    io.to(roomCode).emit("game_start", { totalRounds: result.totalRounds });
    Game.beginFirstRound(roomCode);
  });

  socket.on("update_password", ({ roomCode, password }) => {
    const result = Game.handlePasswordUpdate(roomCode, socket.id, password);
    if (result.error) return;
    socket.emit("password_result", result);
  });

  socket.on("next_round", ({ roomCode }) => {
    const room = RoomManager.getRoom(roomCode);
    if (!room || room.admin !== socket.id) return;
    Game.nextRound(roomCode);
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
