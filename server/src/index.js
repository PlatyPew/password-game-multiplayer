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

io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);
});

const PORT = 3001;
httpServer.listen(PORT, async () => {
    await loadRules();
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Loaded ${getAllRules().length} rules`);
});
