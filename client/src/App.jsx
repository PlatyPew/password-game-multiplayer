import { useState } from 'react';

export default function App() {
  const [page, setPage] = useState('lobby');

  return (
    <div>
      <h1>Password Game - Multiplayer</h1>
      {page === 'lobby' && <p>Lobby placeholder</p>}
      {page === 'game' && <p>Game placeholder</p>}
    </div>
  );
}
