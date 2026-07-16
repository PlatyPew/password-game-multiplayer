import { useCallback, useEffect, useState } from "react";
import "./WaitingRoom.css";

export default function WaitingRoom({ socket, roomInfo, onStartGame, onLeave }) {
  const { roomCode, players: initialPlayers, config: initialConfig, isAdmin } = roomInfo;
  const [players, setPlayers] = useState(initialPlayers);
  const [config, setConfig] = useState(initialConfig);
  const [numRounds, setNumRounds] = useState(config.numRounds);
  const [timerDuration, setTimerDuration] = useState(config.timerDuration);

  useEffect(() => {
    function handlePlayerJoined(data) {
      setPlayers(data.players);
    }
    function handlePlayerLeft(data) {
      setPlayers(data.players);
    }
    function handleConfigUpdated(data) {
      setConfig(data.config);
      setNumRounds(data.config.numRounds);
      setTimerDuration(data.config.timerDuration);
    }
    function handleAdminChanged(data) {
      setPlayers((prev) =>
        prev.map((p) => ({
          ...p,
          isAdmin: p.socketId === data.adminId,
        })),
      );
    }
    function handleGameStart() {
      onStartGame();
    }

    socket.on("player_joined", handlePlayerJoined);
    socket.on("player_left", handlePlayerLeft);
    socket.on("config_updated", handleConfigUpdated);
    socket.on("admin_changed", handleAdminChanged);
    socket.on("game_start", handleGameStart);

    return () => {
      socket.off("player_joined", handlePlayerJoined);
      socket.off("player_left", handlePlayerLeft);
      socket.off("config_updated", handleConfigUpdated);
      socket.off("admin_changed", handleAdminChanged);
      socket.off("game_start", handleGameStart);
    };
  }, [socket, onStartGame]);

  const handleStartGame = useCallback(() => {
    socket.emit("start_game", { roomCode });
  }, [socket, roomCode]);

  const handleUpdateConfig = useCallback(() => {
    socket.emit("update_config", {
      roomCode,
      config: { numRounds: Math.max(1, numRounds), timerDuration: Math.max(10, timerDuration) },
    });
  }, [socket, roomCode, numRounds, timerDuration]);

  return (
    <div className="waiting-room">
      <div className="waiting-header">
        <h2>Room: {roomCode}</h2>
        <button className="leave-btn" onClick={onLeave}>
          Leave
        </button>
      </div>

      <div className="waiting-body">
        <div className="waiting-players">
          <h3>Players ({players.length})</h3>
          <ul className="player-list">
            {players.map((p) => (
              <li key={p.socketId} className="player-item">
                <span className="player-name">{p.nickname}</span>
                {p.isAdmin && <span className="player-badge">Host</span>}
              </li>
            ))}
          </ul>
        </div>

        {isAdmin && (
          <div className="waiting-config">
            <h3>Game Settings</h3>
            <div className="config-field">
              <label>Number of Rounds</label>
              <input
                type="number"
                min="1"
                max="35"
                value={numRounds}
                onChange={(e) => setNumRounds(Number(e.target.value))}
              />
            </div>
            <div className="config-field">
              <label>Timer (seconds)</label>
              <input
                type="number"
                min="10"
                max="300"
                value={timerDuration}
                onChange={(e) => setTimerDuration(Number(e.target.value))}
              />
            </div>
            <button className="save-config-btn" onClick={handleUpdateConfig}>
              Save Settings
            </button>
            <button className="start-btn" onClick={handleStartGame}>
              Start Game
            </button>
          </div>
        )}

        {!isAdmin && (
          <div className="waiting-status">
            <p>Waiting for the host to start the game...</p>
          </div>
        )}
      </div>
    </div>
  );
}
