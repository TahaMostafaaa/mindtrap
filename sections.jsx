// sections.jsx — Hero, Moods, Play, Footer

const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ── Mood data ───────────────────────────────────────────────
const MOODS = [
  {
    id: 'logic', name: 'Logic', sub: 'I — Reason',
    desc: 'Planning, analysis, safety. The cold architecture of intention. Logic Thoughts cost nothing — but neither do they bend the board.',
    role: 'Free / Planning',
    weight: '1–2',
    color: 'var(--mood-logic)',
  },
  {
    id: 'illusion', name: 'Illusion', sub: 'II — Mirage',
    desc: 'Manipulation, forced Mood change, misdirection. Costly, but capable of moving another mind against its will.',
    role: 'High Cost / Manipulate',
    weight: '3–4',
    color: 'var(--mood-illusion)',
  },
  {
    id: 'fear', name: 'Fear', sub: 'III — Dread',
    desc: 'Pressure, punishment, traps. Cheap aggression that erodes opponents one Knowledge at a time, and stalls victory at the gate.',
    role: 'Cheap / Pressure',
    weight: '2–3',
    color: 'var(--mood-fear)',
  },
  {
    id: 'memory', name: 'Memory', sub: 'IV — Echo',
    desc: 'Defense, recovery, remembering. The shield against forced Change Mood and the trap underfoot. Free — but only when you have something to remember.',
    role: 'Free / Defense',
    weight: '1–2',
    color: 'var(--mood-memory)',
  },
];

// ── Hero ────────────────────────────────────────────────────
function Hero() {
  return (
    <section className="hero" id="hero" data-screen-label="Hero">
      <div className="hero-wheel-wrap">
        <MindWheel size={900} interactive={false} showLabels={false} spinning={true} />
      </div>
      <div className="hero-content">
        <div className="eyebrow">A circular game of mind, trap, and intention</div>
        <h1>
          Mind<span className="ampersand">·</span>Trap
        </h1>
        <p className="tag">
          Experience all four <em>Moods</em>, hoard <em>Knowledge</em>, plant traps no one owns —
          then <em>Open the MindTrap</em> before another mind opens you.
        </p>
        <div className="hero-cta">
          <a href="Play.html" className="btn"><span className="dot"></span>Enter the Mind Wheel</a>
          <a href="#moods" className="btn btn-ghost">Read the Moods</a>
        </div>
        <div className="hero-meta">
          <span>2–4 <b>Players</b></span>
          <span>30–60 <b>Minutes</b></span>
          <span>Ages <b>14+</b></span>
        </div>
      </div>
      <div className="scroll-cue">Descend</div>
    </section>
  );
}

// ── Mood Glyphs (geometric, original, distinct per mood) ────
function MoodGlyph({ mood }) {
  const stroke = `var(--mood-${mood.id})`;
  if (mood.id === 'logic') {
    // Concentric squares — order/architecture
    return (
      <svg viewBox="0 0 100 100" fill="none" stroke={stroke} strokeWidth="0.8">
        <circle cx="50" cy="50" r="40" opacity="0.4" />
        <rect x="22" y="22" width="56" height="56" />
        <rect x="32" y="32" width="36" height="36" opacity="0.7" />
        <rect x="42" y="42" width="16" height="16" opacity="0.5" />
        <line x1="50" y1="10" x2="50" y2="90" opacity="0.3" />
        <line x1="10" y1="50" x2="90" y2="50" opacity="0.3" />
        <circle cx="50" cy="50" r="3" fill={stroke} stroke="none" />
      </svg>
    );
  }
  if (mood.id === 'illusion') {
    // Overlapping triangles / mirage
    return (
      <svg viewBox="0 0 100 100" fill="none" stroke={stroke} strokeWidth="0.8">
        <circle cx="50" cy="50" r="40" opacity="0.4" />
        <polygon points="50,18 80,72 20,72" />
        <polygon points="50,82 80,28 20,28" opacity="0.7" />
        <circle cx="50" cy="50" r="6" opacity="0.5" />
        <circle cx="50" cy="50" r="2" fill={stroke} stroke="none" />
      </svg>
    );
  }
  if (mood.id === 'fear') {
    // Inward spikes / pressure
    return (
      <svg viewBox="0 0 100 100" fill="none" stroke={stroke} strokeWidth="0.8">
        <circle cx="50" cy="50" r="40" opacity="0.4" />
        {[0,1,2,3,4,5,6,7].map(i => {
          const a = i * 45 * Math.PI / 180;
          const x1 = 50 + 40 * Math.cos(a);
          const y1 = 50 + 40 * Math.sin(a);
          const x2 = 50 + 16 * Math.cos(a);
          const y2 = 50 + 16 * Math.sin(a);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
        <circle cx="50" cy="50" r="14" opacity="0.6" />
        <circle cx="50" cy="50" r="3" fill={stroke} stroke="none" />
      </svg>
    );
  }
  if (mood.id === 'memory') {
    // Spiraled rings / echo
    return (
      <svg viewBox="0 0 100 100" fill="none" stroke={stroke} strokeWidth="0.8">
        <circle cx="50" cy="50" r="40" opacity="0.4" />
        <circle cx="50" cy="50" r="32" opacity="0.5" />
        <circle cx="50" cy="50" r="24" opacity="0.6" />
        <circle cx="50" cy="50" r="16" opacity="0.7" />
        <circle cx="50" cy="50" r="8" opacity="0.8" />
        <circle cx="50" cy="50" r="2" fill={stroke} stroke="none" />
        <path d="M 50 10 A 40 40 0 0 1 90 50" opacity="0.9" strokeWidth="1.2" />
      </svg>
    );
  }
  return null;
}

// ── Moods section ──────────────────────────────────────────
function Moods() {
  return (
    <section className="moods" id="moods" data-screen-label="Four Moods">
      <div className="moods-head">
        <div>
          <div className="section-tag">I · The Four Moods</div>
          <h2 style={{marginTop: 16}}>Four sectors. Four <em>states of mind</em>.</h2>
        </div>
        <p>
          The board is not a map. It is a mind, split into four quadrants you must each
          inhabit in turn. Each Mood permits its own Thoughts, asks its own price, and rewards
          its own kind of cunning. To win, you must learn all four.
        </p>
      </div>
      <div className="moods-grid">
        {MOODS.map((m, i) => (
          <div
            key={m.id}
            className="mood-card"
            style={{'--mood-color': m.color}}
          >
            <div className="mood-num">{`0${i+1} / 04`}</div>
            <div className="mood-glyph-wrap"><MoodGlyph mood={m} /></div>
            <h3>{m.name}<small>{m.sub}</small></h3>
            <p className="mood-desc">{m.desc}</p>
            <div className="mood-row">
              <span>{m.role}</span>
              <span><b>{m.weight}</b></span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Play (interactive) ──────────────────────────────────────
function FreeWheel() {
  const startCell = 'logic-2-1';
  const [pos, setPos] = useState(startCell);
  const [visited, setVisited] = useState({ logic: true, illusion: false, fear: false, memory: false });
  const [knowledge, setKnowledge] = useState(2);
  const [traps, setTraps] = useState([]);
  const [log, setLog] = useState([
    { turn: 1, text: 'Mind initialized in LOGIC. Experience token acquired.', moodId: 'logic' },
  ]);
  const [turn, setTurn] = useState(1);

  const currentCell = CELL_BY_ID[pos];
  const currentMood = currentCell?.sector;
  const adjacent = neighborsOf(pos);
  const allCollected = Object.values(visited).every(Boolean);
  const canWin = allCollected && knowledge >= 5;

  const addLog = useCallback((text, moodId) => {
    setLog(l => [{ turn, text, moodId, new: true }, ...l.map(e => ({...e, new: false}))]);
  }, [turn]);

  const handleCellClick = (cellId, cell) => {
    if (cellId === pos) return;
    // Allow only adjacent cells in same sector — that's normal movement
    if (cell.sector !== currentMood) {
      addLog(`Cannot cross Moods by movement. Use Change Mood.`, currentMood);
      return;
    }
    if (!adjacent.includes(cellId)) {
      addLog(`Move one space at a time inside ${currentMood.toUpperCase()}.`, currentMood);
      return;
    }
    // Trap check
    if (traps.includes(cellId)) {
      setTraps(t => t.filter(x => x !== cellId));
      setKnowledge(k => Math.max(0, k - 1));
      addLog(`A trap triggers. −1 Knowledge.`, 'fear');
    }
    setPos(cellId);
    if (!visited[cell.sector]) {
      setVisited(v => ({ ...v, [cell.sector]: true }));
      addLog(`First entry into ${cell.sector.toUpperCase()}. Experience token acquired.`, cell.sector);
    }
    setTurn(t => t + 1);
  };

  const changeMood = (direction) => {
    const target = changeMoodTarget(pos, direction);
    if (!target) return;
    const targetCell = CELL_BY_ID[target];
    setPos(target);
    if (!visited[targetCell.sector]) {
      setVisited(v => ({ ...v, [targetCell.sector]: true }));
      addLog(`Change Mood to ${targetCell.sector.toUpperCase()}. Experience token acquired.`, targetCell.sector);
    } else {
      addLog(`Change Mood ${direction.toUpperCase()} → ${targetCell.sector.toUpperCase()}.`, targetCell.sector);
    }
    setTurn(t => t + 1);
  };

  const placeTrap = () => {
    if (knowledge < 1) {
      addLog(`Insufficient Knowledge for a trap.`, 'fear');
      return;
    }
    // Place a trap at a random unoccupied cell in current Mood that isn't the player's space
    const candidates = ALL_CELLS.filter(c => c.sector === currentMood && c.id !== pos && !traps.includes(c.id));
    if (!candidates.length) return;
    const choice = candidates[Math.floor(Math.random() * candidates.length)];
    setTraps(t => [...t, choice.id]);
    setKnowledge(k => k - 1);
    addLog(`A neutral trap is placed in ${currentMood.toUpperCase()}.`, currentMood);
    setTurn(t => t + 1);
  };

  const gainKnowledge = () => {
    // Stand-in for "Draw Thought" — keeps the demo simple
    setKnowledge(k => k + 1);
    addLog(`Knowledge studied. +1.`, currentMood);
    setTurn(t => t + 1);
  };

  const openTrap = () => {
    if (!canWin) {
      addLog(`Cannot Open the MindTrap yet — need all 4 tokens and 5 Knowledge.`, 'fear');
      return;
    }
    addLog(`MIND TRAP OPENED. The wheel completes.`, 'logic');
    setKnowledge(k => k - 5);
  };

  const reset = () => {
    setPos(startCell);
    setVisited({ logic: true, illusion: false, fear: false, memory: false });
    setKnowledge(2);
    setTraps([]);
    setLog([{ turn: 1, text: 'Mind initialized in LOGIC. Experience token acquired.', moodId: 'logic' }]);
    setTurn(1);
  };

  return (
    <div className="play-stage">
        {/* Left panel */}
        <div className="play-panel">
          <h4>State</h4>
          <div className="panel-block">
            <span className="lbl">Current Mood</span>
            <span className="val" style={{color: `var(--mood-${currentMood})`}}>
              {currentMood?.toUpperCase()}
            </span>
          </div>
          <div className="panel-block">
            <span className="lbl">Knowledge</span>
            <span className="val">
              <span style={{color: 'var(--gold-bright)'}}>{knowledge}</span>
              <span style={{color: 'var(--ink-60)', fontSize: 12, marginLeft: 8, fontFamily: 'var(--font-mono)'}}>/ 5 to open</span>
            </span>
          </div>
          <div className="panel-block">
            <span className="lbl">Experience Tokens</span>
            <div className="tokens">
              {MOODS.map(m => (
                <div
                  key={m.id}
                  className={`token ${visited[m.id] ? 'collected' : ''}`}
                  style={{'--mood-color': `var(--mood-${m.id})`}}
                  title={m.name}
                >
                  <div className="glyph"><MoodGlyph mood={m} /></div>
                  <span className="name">{m.name.slice(0, 3)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="panel-block">
            <span className="lbl">Turn</span>
            <span className="val" style={{fontFamily: 'var(--font-mono)', fontSize: 18}}>
              {String(turn).padStart(3, '0')}
            </span>
          </div>
        </div>

        {/* Wheel */}
        <div className="stage-wheel">
          <MindWheel
            size={680}
            interactive={true}
            currentMood={currentMood}
            playerPos={pos}
            adjacent={adjacent}
            traps={traps}
            onCellClick={handleCellClick}
          />
        </div>

        {/* Right panel */}
        <div className="play-panel">
          <h4>Actions</h4>
          <div className="actions">
            <button className="btn" onClick={() => changeMood('ccw')}>
              ⟲ Change Mood
            </button>
            <button className="btn" onClick={() => changeMood('cw')}>
              Change Mood ⟳
            </button>
            <button className="btn wide" onClick={placeTrap} disabled={knowledge < 1}>
              <span className="dot"></span>Place Trap · 1K
            </button>
            <button className="btn wide btn-ghost" onClick={gainKnowledge}>
              Study (Draw) · +1K
            </button>
            <button className="btn wide" onClick={openTrap} disabled={!canWin}
              style={canWin ? {borderColor: 'var(--gold-bright)', color: 'var(--gold-bright)', boxShadow: '0 0 24px -4px var(--gold-bright)'} : {}}>
              <span className="dot"></span>Open the MindTrap · 5K
            </button>
            <button className="btn wide btn-ghost" onClick={reset} style={{marginTop: 4}}>
              Reset Mind
            </button>
          </div>
          <h4 style={{marginTop: 8}}>Legend</h4>
          <div className="legend">
            <div><kbd>•</kbd>Click any glowing space to move.</div>
            <div style={{marginTop: 6}}><kbd>×</kbd>Trap. Costs −1 Knowledge if entered.</div>
            <div style={{marginTop: 6}}><kbd>◯</kbd>Mind Core. The center holds.</div>
          </div>
          <h4 style={{marginTop: 8}}>Log</h4>
          <div className="log">
            {log.slice(0, 12).map((e, i) => (
              <div key={`${e.turn}-${i}`} className={`entry ${e.new ? 'new' : ''}`}>
                <span className="turn">T{String(e.turn).padStart(2,'0')}</span>
                <span style={e.moodId ? {color: `var(--mood-${e.moodId})`} : {}}>{e.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
  );
}

// ── Footer ─────────────────────────────────────────────────
function Footer() {
  return (
    <footer className="footer">
      <div>
        <h5>MindTrap</h5>
        <p>A circular game of intention, manipulation, and the wheel of mind. 2–4 players. 30–60 minutes.</p>
      </div>
      <div>
        <h5>Status</h5>
        <p>Prototype · Balance Pass 03</p>
        <p style={{marginTop: 8}}>24-card Thought Deck<br/>6 ×4 Moods</p>
      </div>
      <div className="col-right">
        <h5>Signal</h5>
        <a href="#">press@mindtrap.game</a>
        <a href="#">backers · join the wheel</a>
        <a href="#">publisher inquiries</a>
      </div>
    </footer>
  );
}

// ── Top bar ────────────────────────────────────────────────
function TopBar() {
  return (
    <div className="topbar">
      <div className="brand">
        <span className="brand-glyph"></span>
        MindTrap
      </div>
      <nav>
        <a href="#moods">Moods</a>
        <a href="Play.html">Play</a>
        <a href="#footer">Signal</a>
      </nav>
      <div className="meta">
        <span>v 0.3 · Prototype</span>
      </div>
    </div>
  );
}

Object.assign(window, { Hero, Moods, FreeWheel, Footer, TopBar, MOODS, MoodGlyph });
