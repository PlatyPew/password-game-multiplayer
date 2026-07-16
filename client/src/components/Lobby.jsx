import { useState } from "react";
import "./Lobby.css";

export default function Lobby({ socket, onEnterRoom }) {
  const [tab, setTab] = useState("create");
  const [nickname, setNickname] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!nickname.trim()) {
      setError("Enter a nickname");
      return;
    }

    if (tab === "create") {
      socket.emit("create_room", { nickname: nickname.trim() });
      socket.once("room_created", (data) => {
        onEnterRoom({ ...data, isAdmin: true, nickname: nickname.trim() });
      });
      socket.once("room_error", (data) => setError(data.message));
    } else {
      if (!roomCode.trim()) {
        setError("Enter a room code");
        return;
      }
      socket.emit("join_room", { roomCode: roomCode.trim(), nickname: nickname.trim() });
      socket.once("room_joined", (data) => {
        onEnterRoom({ ...data, isAdmin: false, nickname: nickname.trim() });
      });
      socket.once("room_error", (data) => setError(data.message));
    }
  }

  return (
    <div className="lobby">
      <h1 className="lobby-title">Password Game</h1>
      <p className="lobby-subtitle">Multiplayer</p>

      <div className="lobby-tabs">
        <button
          className={`lobby-tab ${tab === "create" ? "active" : ""}`}
          onClick={() => setTab("create")}
        >
          Create Room
        </button>
        <button
          className={`lobby-tab ${tab === "join" ? "active" : ""}`}
          onClick={() => setTab("join")}
        >
          Join Room
        </button>
      </div>

      <form className="lobby-form" onSubmit={handleSubmit}>
        <input
          className="lobby-input"
          placeholder="Your nickname"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={20}
          autoFocus
        />

        {tab === "join" && (
          <input
            className="lobby-input"
            placeholder="Room code (6 digits)"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            maxLength={6}
          />
        )}

        {error && <p className="lobby-error">{error}</p>}

        <button className="lobby-submit" type="submit">
          {tab === "create" ? "Create Room" : "Join Room"}
        </button>
      </form>
    </div>
  );
}
