import { useState, useEffect, useCallback, useRef } from "react";
import "./Game.css";

export default function Game({ socket, roomInfo, onGameEnd }) {
  const { roomCode, isAdmin } = roomInfo;

  const [phase, setPhase] = useState("playing"); // 'playing' | 'intermission' | 'gameOver'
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
  const [roundScores, setRoundScores] = useState([]);
  const [cumulativeScores, setCumulativeScores] = useState([]);
  const [finalScores, setFinalScores] = useState([]);

  useEffect(() => {
    function handleRoundStart(data) {
      setPhase("playing");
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
      setPhase("intermission");
      setRoundScores(data.scores);
      setTimerEndAt(null);
      setRemaining(0);

      setCumulativeScores((prev) => {
        const map = new Map(prev.map((s) => [s.socketId, s.score]));
        data.scores.forEach((s) => {
          map.set(s.socketId, (map.get(s.socketId) || 0) + s.score);
        });
        return [...map.entries()]
          .map(([socketId, score]) => {
            const player = data.scores.find((s) => s.socketId === socketId);
            return { socketId, nickname: player?.nickname || "?", score };
          })
          .sort((a, b) => b.score - a.score);
      });
    }

    function handleGameEnd(data) {
      setPhase("gameOver");
      setFinalScores(data.scores);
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

  const handleNextRound = useCallback(() => {
    socket.emit("next_round", { roomCode });
  }, [socket, roomCode]);

  const formatTime = (s) => {
    if (s == null) return "--:--";
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (phase === "gameOver") {
    return (
      <div className="gameover-screen">
        <h1 className="gameover-title">Game Over!</h1>
        <div className="final-scores">
          <h2>Final Standings</h2>
          <ol className="score-list">
            {finalScores.map((s, i) => (
              <li key={s.socketId} className="score-item">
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

  if (phase === "intermission") {
    return (
      <div className="intermission-screen">
        <h2 className="intermission-title">Round {round} Results</h2>

        <div className="intermission-scores">
          <h3>Round Scores</h3>
          <div className="round-score-list">
            {roundScores.map((s) => (
              <div key={s.socketId} className="round-score-row">
                <span className="round-score-name">{s.nickname}</span>
                {s.position ? (
                  <span className="round-score-detail">
                    #{s.position} ({s.timeMs}ms)
                  </span>
                ) : (
                  <span className="round-score-none">Did not complete</span>
                )}
                <span className="round-score-pts">+{s.score}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="intermission-total">
          <h3>Current Standings</h3>
          <div className="total-score-list">
            {cumulativeScores.map((s, i) => (
              <div key={s.socketId} className="total-score-row">
                <span className="total-score-pos">{i + 1}</span>
                <span className="total-score-name">{s.nickname}</span>
                <span className="total-score-pts">{s.score}</span>
              </div>
            ))}
          </div>
        </div>

        {isAdmin ? (
          <button className="next-round-btn" onClick={handleNextRound}>
            {round < totalRounds ? "Next Round" : "Finish Game"}
          </button>
        ) : (
          <p className="waiting-next">Waiting for host to start the next round...</p>
        )}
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
          {formatTime(remaining)}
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
            {rules.map((rule) => {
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
              {cumulativeScores.length === 0 && (
                <p className="sidebar-empty">Waiting for scores...</p>
              )}
              {cumulativeScores.map((s, i) => (
                <div key={s.socketId} className="sidebar-score-row">
                  <span className="sidebar-pos">{i + 1}</span>
                  <span className="sidebar-name">{s.nickname}</span>
                  <span className="sidebar-pts">{s.score}</span>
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
