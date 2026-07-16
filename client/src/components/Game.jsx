import { useState, useEffect, useCallback, useRef } from "react";
import "./Game.css";

export default function Game({ socket, roomInfo, onGameEnd }) {
  const { roomCode } = roomInfo;

  const [password, setPassword] = useState("");
  const [round, setRound] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [currentRule, setCurrentRule] = useState(null);
  const [rules, setRules] = useState([]);
  const [results, setResults] = useState([]);
  const [timerEndAt, setTimerEndAt] = useState(null);
  const [remaining, setRemaining] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [completions, setCompletions] = useState([]);
  const [scores, setScores] = useState([]);
  const [gameOver, setGameOver] = useState(false);
  const resultsRef = useRef([]);

  useEffect(() => {
    function handleRoundStart(data) {
      setRound(data.round);
      setTotalRounds(data.totalRounds);
      setCurrentRule(data.rule);
      setRules(data.rules);
      setTimerEndAt(data.timerEndAt);
      setRemaining(Math.max(0, Math.floor((data.timerEndAt - Date.now()) / 1000)));
      setPassword("");
      setResults([]);
      setCompleted(false);
      setCompletions([]);
      setGameOver(false);
    }

    function handlePasswordResult(data) {
      setResults(data.results);
      if (data.allPassed) {
        setCompleted(true);
      }
    }

    function handlePlayerCompleted(data) {
      setCompletions((prev) => [...prev, data]);
    }

    function handleRoundEnd(data) {
      setScores(data.scores);
      setTimerEndAt(null);
      setRemaining(0);
    }

    function handleGameEnd(data) {
      setGameOver(true);
      setScores(data.scores);
    }

    socket.on("round_start", handleRoundStart);
    socket.on("password_result", handlePasswordResult);
    socket.on("player_completed", handlePlayerCompleted);
    socket.on("round_end", handleRoundEnd);
    socket.on("game_end", handleGameEnd);

    return () => {
      socket.off("round_start", handleRoundStart);
      socket.off("password_result", handlePasswordResult);
      socket.off("player_completed", handlePlayerCompleted);
      socket.off("round_end", handleRoundEnd);
      socket.off("game_end", handleGameEnd);
    };
  }, [socket]);

  useEffect(() => {
    if (timerEndAt == null) return;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.floor((timerEndAt - Date.now()) / 1000));
      setRemaining(rem);
      if (rem <= 0) clearInterval(interval);
    }, 200);
    return () => clearInterval(interval);
  }, [timerEndAt]);

  const handlePasswordChange = useCallback(
    (e) => {
      const val = e.target.value;
      setPassword(val);
      socket.emit("update_password", { roomCode, password: val });
    },
    [socket, roomCode],
  );

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const passedCount = results.filter((r) => r.passed).length;

  if (gameOver) {
    return (
      <div className="game-over">
        <h1>Game Over!</h1>
        <div className="final-scores">
          <h2>Final Scores</h2>
          <ol className="score-list">
            {scores.map((s, i) => (
              <li key={i} className="score-item">
                <span className="score-rank">{i + 1}</span>
                <span className="score-name">{s.nickname}</span>
                <span className="score-pts">{s.score}</span>
              </li>
            ))}
          </ol>
        </div>
        <button className="back-lobby-btn" onClick={onGameEnd}>
          Back to Lobby
        </button>
      </div>
    );
  }

  return (
    <div className="game">
      <div className="game-header">
        <div className="round-info">
          Round {round} / {totalRounds}
        </div>
        <div className={`timer ${remaining <= 10 ? "timer-warn" : ""}`}>
          {remaining != null ? formatTime(remaining) : "--:--"}
        </div>
      </div>

      <div className="game-body">
        <div className="game-main">
          <div className="current-rule-box">
            <span className="rule-label">New Rule</span>
            <span className="rule-name">{currentRule?.name}</span>
            <span className="rule-desc">{currentRule?.description}</span>
          </div>

          <div className="password-section">
            <input
              className={`password-input ${completed ? "password-done" : ""}`}
              type="text"
              placeholder="Type your password..."
              value={password}
              onChange={handlePasswordChange}
              autoFocus
              disabled={completed}
            />
            {completed && <div className="completed-badge">Round Complete!</div>}
          </div>

          <div className="rules-list">
            <h3>Active Rules</h3>
            {rules.map((rule, i) => {
              const res = results.find((r) => r.ruleId === rule.id);
              const passed = res ? res.passed : false;
              return (
                <div key={rule.id} className={`rule-item ${passed ? "rule-pass" : "rule-fail"}`}>
                  <div className="rule-header">
                    <span className="rule-icon">{passed ? "\u2713" : "\u2717"}</span>
                    <span className="rule-item-name">{rule.name}</span>
                  </div>
                  <p className="rule-item-desc">{rule.description}</p>
                  {res?.message && !passed && <p className="rule-item-msg">{res.message}</p>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="game-sidebar">
          <div className="sidebar-section">
            <h3>
              Scoreboard
              {round > 0 && <span className="round-badge">R{round}</span>}
            </h3>
            <div className="sidebar-scores">
              {scores.length === 0 && <p className="sidebar-empty">Waiting for scores...</p>}
              {scores.map((s, i) => (
                <div key={s.socketId} className="sidebar-score-row">
                  <span className="sidebar-pos">{i + 1}</span>
                  <span className="sidebar-name">{s.nickname}</span>
                  <span className="sidebar-pts">{s.score}</span>
                  {s.position && <span className="sidebar-pos-badge">#{s.position}</span>}
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar-section">
            <h3>Completions</h3>
            {completions.length === 0 && <p className="sidebar-empty">No one has completed yet</p>}
            {completions.map((c, i) => (
              <div key={i} className="completion-row">
                <span className="completion-pos">#{c.position}</span>
                <span className="completion-name">{c.nickname}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
