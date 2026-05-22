// play-app.jsx — root for Play.html.
//
// Routes (read from ?room= and room.status):
//   no ?room=                 → Landing: Create | Join
//   ?room=<code>, lobby       → Lobby view (waiting for players, host can start)
//   ?room=<code>, playing     → GameArena (existing game UI fed from room state)
//   ?room=<code>, finished    → Win overlay
//   ?room=<code>, abandoned   → Abandoned notice

const PLAY_TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "paletteName": "Ornate"
}/*EDITMODE-END*/;

function PlayApp() {
  const [t, setTweak] = useTweaks(PLAY_TWEAK_DEFAULTS);
  const [code, setCode] = React.useState(() => getRoomCodeFromUrl());

  React.useEffect(() => {
    const pal = PALETTES[t.paletteName] || PALETTES.Ornate;
    const root = document.documentElement.style;
    for (const id of ['logic', 'illusion', 'fear', 'memory']) {
      root.setProperty(`--mood-${id}`, pal[id].base);
      root.setProperty(`--mood-${id}-bg`, pal[id].bg);
      root.setProperty(`--mood-${id}-glow`, pal[id].glow);
      root.setProperty(`--mood-${id}-text`, pal[id].text);
    }
  }, [t.paletteName]);

  const enterRoom = (newCode) => {
    setRoomCodeInUrl(newCode);
    setCode(newCode);
  };
  const leave = async () => {
    if (code) { try { await leaveRoom(code); } catch (e) {} }
    setRoomCodeInUrl(null);
    setCode(null);
  };

  return (
    <React.Fragment>
      <div className="backdrop"></div>
      <div className="vignette"></div>
      <div className="page">
        <PlayTopBar code={code} onLeave={leave} />
        {!code && <LandingChooser onEnter={enterRoom} />}
        {code && <RoomScreen code={code} onLeave={leave} />}
      </div>
      <TweaksPanel title="Tweaks · MindTrap">
        <TweakSection label="Board Palette" />
        <TweakSelect
          label="Mood colors"
          value={t.paletteName}
          options={Object.keys(PALETTES)}
          onChange={(v) => setTweak('paletteName', v)}
        />
      </TweaksPanel>
    </React.Fragment>
  );
}

// Local PALETTES copy — same as in app.jsx. Could DRY later but copy keeps
// the two pages self-contained.
const PALETTES = {
  'Ornate': {
    logic:    { base: '#3a6db8', bg: '#14223f', glow: '#7ec0ff', text: '#9ec8ff' },
    illusion: { base: '#6b32a8', bg: '#2a1146', glow: '#c79aff', text: '#c79aff' },
    fear:     { base: '#a83232', bg: '#3a0e10', glow: '#ff8a72', text: '#ff8a72' },
    memory:   { base: '#2f7a3d', bg: '#0e2618', glow: '#8be0a0', text: '#8be0a0' },
  },
  'Luminous': {
    logic:    { base: '#5d8fff', bg: '#1a2a55', glow: '#a8c8ff', text: '#b8d0ff' },
    illusion: { base: '#a070ff', bg: '#34195a', glow: '#dabaff', text: '#e0c5ff' },
    fear:     { base: '#ff6b5b', bg: '#4a1410', glow: '#ffa890', text: '#ffb8a0' },
    memory:   { base: '#5fc285', bg: '#143020', glow: '#a8efbb', text: '#b8f0c8' },
  },
  'Arcane': {
    logic:    { base: '#5a7090', bg: '#1a2330', glow: '#a0b8d0', text: '#b8c8e0' },
    illusion: { base: '#8a5fb0', bg: '#2a1638', glow: '#c0a0d8', text: '#d0b0e0' },
    fear:     { base: '#a85050', bg: '#321010', glow: '#d89890', text: '#e0a8a0' },
    memory:   { base: '#4a8c6b', bg: '#152820', glow: '#a8c8b8', text: '#b8d0c0' },
  },
  'Ember': {
    logic:    { base: '#5a4d8a', bg: '#1c1830', glow: '#b0a0e0', text: '#c0b0e8' },
    illusion: { base: '#8a4090', bg: '#28122a', glow: '#d090d8', text: '#d8a0e0' },
    fear:     { base: '#b85a30', bg: '#3a1408', glow: '#ffaa60', text: '#ffba70' },
    memory:   { base: '#5a8a4a', bg: '#1a2a14', glow: '#aad898', text: '#b8e0a8' },
  },
};

function PlayTopBar({ code, onLeave }) {
  return (
    <div className="topbar">
      <div className="brand">
        <span className="brand-glyph"></span>
        <a href="MindTrap.html" style={{color: 'inherit'}}>MindTrap</a>
      </div>
      <nav>
        <a href="MindTrap.html">Landing</a>
        <a href="MindTrap.html#moods">Moods</a>
      </nav>
      <div className="meta">
        {code ? (
          <button className="mini-btn" onClick={onLeave}>← Leave</button>
        ) : (
          <span>v 0.3 · Prototype</span>
        )}
      </div>
    </div>
  );
}

// ── Landing chooser (no code yet) ───────────────────────────
function LandingChooser({ onEnter }) {
  const [mode, setMode] = React.useState('create'); // 'create' | 'join'
  return (
    <section className="play" id="play">
      <div className="play-head">
        <div className="section-tag">II · The Mind Wheel</div>
        <h2>Enter the <em>Wheel</em>.</h2>
        <p>
          Host a room and share the code with up to three other minds — or join
          an existing room.
        </p>
        <div className="mode-tabs">
          <button className={`mode-tab ${mode==='create'?'active':''}`} onClick={() => setMode('create')}>Create Room</button>
          <button className={`mode-tab ${mode==='join'?'active':''}`} onClick={() => setMode('join')}>Join Room</button>
        </div>
      </div>
      {mode === 'create' ? <CreateRoomForm onCreated={onEnter} /> : <JoinRoomForm onJoined={onEnter} />}
      <FirebaseConfigBanner />
    </section>
  );
}

function CreateRoomForm({ onCreated }) {
  const [numPlayers, setNumPlayers] = React.useState(2);
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);

  const submit = async () => {
    setErr(null); setBusy(true);
    try {
      const code = await createRoom({ numPlayers, hostName: name.trim() || 'Host' });
      onCreated(code);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="setup-stage">
      <h3>Host a <em>Wheel</em></h3>
      <p>Choose how many minds will compete. You'll be Player 1.</p>
      <div className="count-picker">
        {[2, 3, 4].map(n => (
          <div key={n} className={`count-card ${numPlayers===n?'selected':''}`} onClick={() => setNumPlayers(n)}>
            <div className="num">{n}</div>
            <div className="lbl">Players</div>
          </div>
        ))}
      </div>
      <div className="player-rows">
        <div className="player-row">
          <div className="swatch" style={{background: '#e6c275', boxShadow: '0 0 12px #e6c275'}}></div>
          <div className="startMood" style={{color: 'var(--mood-logic)'}}>LOGIC</div>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </div>
      </div>
      {err && <div className="lobby-error">{err}</div>}
      <div style={{display: 'flex', justifyContent: 'center', gap: 12}}>
        <button className="btn" onClick={submit} disabled={busy}>
          <span className="dot"></span>{busy ? 'Creating…' : 'Create Room'}
        </button>
      </div>
    </div>
  );
}

function JoinRoomForm({ onJoined }) {
  const [code, setCode] = React.useState('');
  const [name, setName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState(null);

  const submit = async () => {
    setErr(null); setBusy(true);
    try {
      const c = code.trim().toUpperCase();
      if (c.length !== 6) throw new Error('Codes are 6 characters.');
      await joinRoom({ code: c, name: name.trim() || 'Player' });
      onJoined(c);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="setup-stage">
      <h3>Join a <em>Wheel</em></h3>
      <p>Paste the 6-character code your host gave you.</p>
      <div className="player-rows">
        <div className="player-row" style={{gridTemplateColumns: '90px 1fr'}}>
          <div className="startMood" style={{color: 'var(--gold)'}}>CODE</div>
          <input type="text" value={code} maxLength={6}
                 style={{textTransform: 'uppercase', letterSpacing: '0.2em', fontFamily: 'var(--font-mono)', fontSize: 18}}
                 onChange={(e) => setCode(e.target.value)} placeholder="ABC123" />
        </div>
        <div className="player-row" style={{gridTemplateColumns: '90px 1fr'}}>
          <div className="startMood" style={{color: 'var(--ink-80)'}}>NAME</div>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </div>
      </div>
      {err && <div className="lobby-error">{err}</div>}
      <div style={{display: 'flex', justifyContent: 'center', gap: 12}}>
        <button className="btn" onClick={submit} disabled={busy}>
          <span className="dot"></span>{busy ? 'Joining…' : 'Join Room'}
        </button>
      </div>
    </div>
  );
}

function FirebaseConfigBanner() {
  // If FIREBASE_CONFIG isn't set or init fails, surface the issue prominently.
  const [msg, setMsg] = React.useState(null);
  React.useEffect(() => {
    const fb = initFirebase();
    if (!fb.initialized) setMsg(fb.configError);
  }, []);
  if (!msg) return null;
  return (
    <div className="lobby-error lobby-banner">
      <b>Firebase not configured.</b> {msg}
      <div style={{marginTop: 8, fontSize: 11, color: 'var(--ink-60)', lineHeight: 1.7}}>
        Setup: <code>cp .env.example .env</code> → fill in your Firebase values →
        <code> node scripts/build-firebase-config.mjs</code> → reload this page.
        <br />Where to get the values: Firebase Console → Project Settings → "Your apps" → Web app config.
      </div>
    </div>
  );
}

// ── In-room screen (lobby / game / win / abandoned) ────────
function RoomScreen({ code, onLeave }) {
  const { room, err, myUid, isHost, dispatch } = useRoom(code);

  if (err) {
    return (
      <section className="play"><div className="setup-stage">
        <h3>Connection error</h3>
        <p>{err}</p>
        <div style={{textAlign: 'center', marginTop: 16}}>
          <button className="btn btn-ghost" onClick={onLeave}>← Back to menu</button>
        </div>
      </div></section>
    );
  }
  if (!room) {
    return <section className="play"><div className="setup-stage"><p style={{textAlign: 'center', color: 'var(--ink-60)'}}>Connecting…</p></div></section>;
  }
  if (room.status === 'abandoned') {
    return (
      <section className="play"><div className="setup-stage">
        <h3>Wheel <em>abandoned</em></h3>
        <p>The host left the room.</p>
        <div style={{textAlign: 'center', marginTop: 16}}>
          <button className="btn" onClick={onLeave}><span className="dot"></span>Back to menu</button>
        </div>
      </div></section>
    );
  }
  if (room.status === 'lobby') {
    return <Lobby code={code} room={room} myUid={myUid} isHost={isHost} onLeave={onLeave} />;
  }
  // 'playing' or 'finished' — render the game arena.
  return <OnlineGame code={code} room={room} myUid={myUid} dispatch={dispatch} />;
}

function Lobby({ code, room, myUid, isHost, onLeave }) {
  const players = Object.values(room.players || {}).sort((a, b) => a.slot - b.slot);
  const filled = players.length === room.numPlayers;
  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${code}`;
  const [copied, setCopied] = React.useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };
  const startGame = async () => { try { await startGameAsHost(code); } catch (e) { alert(e.message); } };

  return (
    <section className="play">
      <div className="setup-stage lobby-stage">
        <h3>Room <em>{code}</em></h3>
        <p>{room.numPlayers} minds will compete. Share this code or link with the others.</p>
        <div className="code-display">
          <div className="code-chars">{code.split('').map((ch, i) => <span key={i}>{ch}</span>)}</div>
          <button className="copy-btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
        </div>

        <div className="player-rows" style={{marginTop: 24}}>
          {Array.from({length: room.numPlayers}).map((_, i) => {
            const p = players[i];
            const colors = ['#e6c275', '#9b8aff', '#ff8a72', '#7ee0a0'];
            const moods = ['LOGIC', 'ILLUSION', 'FEAR', 'MEMORY'];
            // Map slot -> mood per engine.STARTING_MOODS_BY_COUNT
            const slotMoods = ({
              2: ['LOGIC', 'FEAR'],
              3: ['LOGIC', 'ILLUSION', 'FEAR'],
              4: ['LOGIC', 'ILLUSION', 'FEAR', 'MEMORY'],
            })[room.numPlayers] || moods;
            return (
              <div key={i} className={`player-row ${p ? 'filled' : 'empty'}`}>
                <div className="swatch" style={{background: colors[i], boxShadow: `0 0 12px ${colors[i]}`}}></div>
                <div className="startMood" style={{color: `var(--mood-${slotMoods[i].toLowerCase()})`}}>{slotMoods[i]}</div>
                <div className="lobby-name">
                  {p ? (
                    <span>{p.name} {p.uid === myUid && <em style={{color: 'var(--gold)', fontFamily: 'var(--font-mono)', fontSize: 10}}> · YOU</em>}</span>
                  ) : (
                    <span style={{color: 'var(--ink-60)', fontStyle: 'italic'}}>Waiting for a mind…</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {isHost ? (
          <div style={{display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24}}>
            <button className="btn" onClick={startGame} disabled={!filled}>
              <span className="dot"></span>{filled ? 'Begin the Wheel' : `Waiting (${players.length}/${room.numPlayers})`}
            </button>
            <button className="btn btn-ghost" onClick={onLeave}>Close room</button>
          </div>
        ) : (
          <div style={{textAlign: 'center', marginTop: 24, color: 'var(--ink-60)', fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.22em', textTransform: 'uppercase'}}>
            Waiting for host to start…
          </div>
        )}
      </div>
    </section>
  );
}

// ── The online game arena (defined in game-ui.jsx, but driven by room state) ──
function OnlineGame({ code, room, myUid, dispatch }) {
  const state = room.state;
  // Map my uid → which slot is "me"
  const mySlot = state ? state.players.findIndex(p => p.uid === myUid) : -1;
  if (!state) return <section className="play"><div className="setup-stage"><p>Initializing game…</p></div></section>;
  return (
    <section className="play" id="play">
      <OnlineArenaTopBar code={code} room={room} />
      <GameBoardOnline state={state} dispatch={dispatch} mySlot={mySlot} />
      {state.phase === 'won' && (
        <WinOverlay state={state} onRestart={async () => {
          // Allow host to recycle the room into a fresh game (same player list).
          const fb = initFirebase();
          if (!fb.initialized) return;
          const playersBySlot = state.players.map(p => ({ uid: p.uid, name: p.name }));
          const newState = initialGame(state.players.length, playersBySlot.map(p => p.name));
          for (let i = 0; i < newState.players.length; i++) newState.players[i].uid = playersBySlot[i].uid;
          await fb.db.ref(`rooms/${code}`).update({ state: newState, status: 'playing' });
        }} />
      )}
      {/* Reveal modals (Pattern Read / Forced Mistake / Recall / Focus Plan)
          are only relevant to the active player; gate by mySlot. */}
      {state.currentPlayer === mySlot && state.pendingReveal?.kind === 'pattern_read' && (
        <RevealModal
          title="Pattern Read"
          subtitle="Choose 1 to keep — the other returns to the top of the deck"
          cardIds={state.pendingReveal.revealed}
          onPick={(id) => dispatch({ type: 'PATTERN_KEEP', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.currentPlayer === mySlot && state.pendingReveal?.kind === 'forced_mistake' && (
        <RevealModal
          title={`Forced Mistake · ${state.players[state.pendingReveal.victim].name}`}
          subtitle="Reveal — choose one to send to discard"
          cardIds={state.pendingReveal.revealed}
          onPick={(id) => dispatch({ type: 'REVEALED_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.currentPlayer === mySlot && state.phase === 'awaiting_self_discard' && (
        <RevealModal
          title="Focus Plan"
          subtitle="Choose a Thought to discard"
          cardIds={state.players[state.currentPlayer].hand}
          onPick={(id) => dispatch({ type: 'SELF_DISCARD_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.currentPlayer === mySlot && state.phase === 'awaiting_discard_pick' && (
        <RevealModal
          title="Recall"
          subtitle="Pick a Logic or Memory Thought from the discard pile"
          cardIds={state.discard.filter(id => ['logic','memory'].includes(CARDS_BY_ID[id].mood))}
          onPick={(id) => dispatch({ type: 'DISCARD_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
    </section>
  );
}

function OnlineArenaTopBar({ code, room }) {
  return (
    <div className="arena-topbar">
      <a href="MindTrap.html" className="mini-btn">← Leave</a>
      <div className="arena-title">MindTrap · Room {code}</div>
      <div style={{width: 80}}></div>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<PlayApp />);
