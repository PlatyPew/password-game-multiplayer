import { useState, useCallback, useRef } from "react";
import useSocket from "./hooks/useSocket.js";
import Lobby from "./components/Lobby.jsx";
import WaitingRoom from "./components/WaitingRoom.jsx";
import Game from "./components/Game.jsx";
import "./App.css";

export default function App() {
    const { socket, connected } = useSocket();
    const [page, setPage] = useState("lobby");
    const roomInfoRef = useRef(null);

    const handleEnterRoom = useCallback((info) => {
        roomInfoRef.current = info;
        setPage("waiting");
    }, []);

    const handleStartGame = useCallback(() => {
        setPage("game");
    }, []);

    const handleLeave = useCallback(() => {
        if (socket) {
            socket.disconnect().connect();
        }
        roomInfoRef.current = null;
        setPage("lobby");
    }, [socket]);

    if (!connected) {
        return (
            <div className="loading">
                <p>Connecting to server...</p>
            </div>
        );
    }

    return (
        <div className="app">
            {page === "lobby" && <Lobby socket={socket} onEnterRoom={handleEnterRoom} />}
            {page === "waiting" && (
                <WaitingRoom
                    socket={socket}
                    roomInfo={roomInfoRef.current}
                    onStartGame={handleStartGame}
                    onLeave={handleLeave}
                />
            )}
            {page === "game" && (
                <Game socket={socket} roomInfo={roomInfoRef.current} onGameEnd={handleLeave} />
            )}
        </div>
    );
}
