// game-ui.jsx — Full game UI (setup, board, panels, modals, overlays)

const { useReducer: useReducerUI } = React;

// ── Play section wrapper with mode tabs ───────────────────
function Play() {
  const [mode, setMode] = React.useState('full');
  return (
    <section className="play" id="play" data-screen-label="Play">
      <div className="play-head">
        <div className="section-tag">II · The Mind Wheel</div>
        <h2>Step inside the <em>wheel</em>.</h2>
        <p>
          Two to four minds. One Wheel. Visit every Mood, hoard Knowledge, plant
          traps no one owns, then <em>Open the MindTrap</em> before another mind opens you.
        </p>
        <div className="mode-tabs">
          <button className={`mode-tab ${mode==='full'?'active':''}`} onClick={() => setMode('full')}>Full Game · 2–4 Players</button>
          <button className={`mode-tab ${mode==='free'?'active':''}`} onClick={() => setMode('free')}>Free Wheel</button>
        </div>
      </div>
      {mode === 'full' ? <FullGame /> : <FreeWheel />}
    </section>
  );
}

// ── Full Game root (owns reducer) ─────────────────────────
function FullGame() {
  const [state, dispatch] = useReducerUI(reducer, null);
  // Top-of-arena mini bar (mode switch + restart) when game active
  const ArenaTopBar = () => state ? (
    <div className="arena-topbar">
      <button className="mini-btn" onClick={() => dispatch({ type: 'RESET' })}>← New Game</button>
      <div className="arena-title">MindTrap · The Mind Wheel</div>
      <div style={{width: 80}}></div>
    </div>
  ) : null;
  if (!state) return <GameSetup onStart={(n, names) => dispatch({ type: 'SETUP_GAME', numPlayers: n, names })} />;
  return (
    <React.Fragment>
      <ArenaTopBar />
      <GameBoard state={state} dispatch={dispatch} />
      {state.phase === 'pass' && <PassOverlay state={state} onDismiss={() => dispatch({ type: 'DISMISS_PASS' })} />}
      {state.phase === 'won' && <WinOverlay state={state} onRestart={() => dispatch({ type: 'RESET' })} />}
      {state.pendingReveal?.kind === 'pattern_read' && (
        <RevealModal
          title="Pattern Read"
          subtitle="Choose 1 to keep — the other is discarded"
          cardIds={state.pendingReveal.revealed}
          onPick={(id) => dispatch({ type: 'PATTERN_KEEP', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.pendingReveal?.kind === 'forced_mistake' && (
        <RevealModal
          title={`Forced Mistake · ${state.players[state.pendingReveal.victim].name}`}
          subtitle="Reveal — choose one to send to discard"
          cardIds={state.pendingReveal.revealed}
          onPick={(id) => dispatch({ type: 'REVEALED_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.phase === 'awaiting_self_discard' && (
        <RevealModal
          title="Focus Plan"
          subtitle="Choose a Thought to discard"
          cardIds={state.players[state.currentPlayer].hand}
          onPick={(id) => dispatch({ type: 'SELF_DISCARD_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
      {state.phase === 'awaiting_discard_pick' && (
        <RevealModal
          title="Recall"
          subtitle="Pick a Logic or Memory Thought from the discard pile"
          cardIds={state.discard.filter(id => ['logic','memory'].includes(CARDS_BY_ID[id].mood))}
          onPick={(id) => dispatch({ type: 'DISCARD_PICK', cardId: id })}
          onCancel={() => dispatch({ type: 'CANCEL_ACTION' })}
        />
      )}
    </React.Fragment>
  );
}

// ── Setup ─────────────────────────────────────────────────
function GameSetup({ onStart }) {
  const [count, setCount] = React.useState(2);
  const [names, setNames] = React.useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const startMoods = ['LOGIC', 'ILLUSION', 'FEAR', 'MEMORY'];
  const colors = ['#e6c275', '#9b8aff', '#ff8a72', '#7ee0a0'];
  return (
    <div className="setup-stage">
      <h3>Begin the <em>Wheel</em></h3>
      <p>Choose how many minds will compete. Each will begin in their own Mood.</p>
      <div className="count-picker">
        {[2, 3, 4].map(n => (
          <div key={n} className={`count-card ${count===n?'selected':''}`} onClick={() => setCount(n)}>
            <div className="num">{n}</div>
            <div className="lbl">Players</div>
          </div>
        ))}
      </div>
      <div className="player-rows">
        {Array.from({length: count}).map((_, i) => (
          <div key={i} className="player-row">
            <div className="swatch" style={{background: colors[i], boxShadow: `0 0 12px ${colors[i]}`}}></div>
            <div className="startMood" style={{color: `var(--mood-${startMoods[i].toLowerCase()})`}}>{startMoods[i]}</div>
            <input
              type="text"
              value={names[i]}
              onChange={(e) => {
                const nn = [...names]; nn[i] = e.target.value; setNames(nn);
              }}
              placeholder={`Player ${i+1}`}
            />
          </div>
        ))}
      </div>
      <div style={{display: 'flex', justifyContent: 'center', gap: 12}}>
        <button className="btn" onClick={() => onStart(count, names.slice(0, count))}>
          <span className="dot"></span>Enter the Wheel
        </button>
      </div>
    </div>
  );
}

// ── Game Board ────────────────────────────────────────────
function GameBoard({ state, dispatch }) {
  const cur = state.players[state.currentPlayer];
  const curCell = cell(cur.pos);
  const curMood = curCell?.sector;

  // Decide highlighted cells & click handler based on phase
  const { highlightCells, onCellClick, pulseColor } = useBoardInteractions(state, dispatch);

  // All player markers
  const markers = state.players.map((p, i) => ({
    cellId: p.pos,
    color: p.color,
    label: `P${i+1}`,
    isCurrent: i === state.currentPlayer,
  }));

  return (
    <div className="game-arena">
      {/* Top HUD */}
      <div className="game-hud">
        <div className="hud-left">
          <span className="hud-item">Turn <b>{String(state.turn).padStart(2, '0')}</b></span>
          <span className="hud-sep"></span>
          <span className="hud-item">Deck <b>{state.deck.length}</b></span>
          <span className="hud-item">Discard <b>{state.discard.length}</b></span>
          <span className="hud-item">Traps <b>{state.traps.length}</b></span>
        </div>
        <div className="hud-center">
          {state.players.map((p, i) => {
            const tokCount = Object.values(p.tokens).filter(Boolean).length;
            const isCur = i === state.currentPlayer;
            return (
              <div key={p.id} className={`opp-pill ${isCur ? 'current' : ''}`}
                   style={{'--player-color': p.color}}>
                <span className="pill-swatch"></span>
                <span className="pill-name">{p.name}</span>
                <span className="pill-stats">
                  <span>K·<b>{p.knowledge}</b></span>
                  <span>◇·<b>{tokCount}</b></span>
                </span>
              </div>
            );
          })}
        </div>
        <div className="hud-right">
          <span className="hud-item">Mood <b>{curMood?.toUpperCase()}</b></span>
        </div>
      </div>

      {/* Center stage */}
      <div className="game-stage">
        <aside className="game-left">
          <CurrentPlayerCard player={cur} mood={curMood} />
          <GameLog state={state} />
        </aside>
        <div className="game-board">
          <MindWheel
            size={900}
            interactive={true}
            currentMood={curMood}
            markers={markers}
            adjacent={highlightCells}
            traps={state.traps.map(t => t.cellId)}
            onCellClick={onCellClick}
            pulseColor={pulseColor}
          />
        </div>
        <aside className="game-right">
          <ActionMenu state={state} dispatch={dispatch} />
        </aside>
      </div>

      {/* Hand at bottom */}
      <HandShelf state={state} dispatch={dispatch} />
    </div>
  );
}

// ── Board interaction logic per phase ─────────────────────
function useBoardInteractions(state, dispatch) {
  const cur = state.players[state.currentPlayer];
  const curCell = cell(cur.pos);
  const curMood = curCell?.sector;
  let highlightCells = [];
  let onCellClick = null;
  let pulseColor = `var(--mood-${curMood})`;

  switch (state.phase) {
    case 'awaiting_move':
      highlightCells = neighborsOf(cur.pos).filter(id => !isCellOccupied(state, id));
      onCellClick = (cellId) => {
        if (highlightCells.includes(cellId)) dispatch({ type: 'MOVE_TO', cellId });
      };
      break;
    case 'awaiting_trap_placement':
      highlightCells = cellsInSector(curMood)
        .filter(c => c.id !== cur.pos && !state.traps.some(t => t.cellId === c.id) && !isCellOccupied(state, c.id))
        .map(c => c.id);
      onCellClick = (cellId) => {
        if (highlightCells.includes(cellId)) dispatch({ type: 'PLACE_TRAP_AT', cellId });
      };
      break;
    case 'awaiting_target_cell': {
      const mode = state.ctx.targetMode;
      if (mode === 'same_level') {
        highlightCells = sameLevelCellsInSector(cur.pos).filter(id => !isCellOccupied(state, id));
      } else if (mode === 'push_dest') {
        highlightCells = state.ctx.pushOptions || [];
        pulseColor = `var(--mood-fear)`;
      } else if (mode === 'trap_dest') {
        const trapCell = state.ctx.trapCell;
        const t = cell(trapCell);
        if (t) {
          highlightCells = cellsInSector(t.sector)
            .filter(c => c.id !== trapCell && !state.traps.some(tr => tr.cellId === c.id) && !isCellOccupied(state, c.id))
            .map(c => c.id);
          pulseColor = `var(--mood-fear)`;
        }
      }
      onCellClick = (cellId) => {
        if (highlightCells.includes(cellId)) dispatch({ type: 'TARGET_CELL', cellId });
      };
      break;
    }
    case 'awaiting_target_trap':
      highlightCells = state.traps
        .filter(t => cell(t.cellId).sector === curMood)
        .map(t => t.cellId);
      pulseColor = `var(--mood-fear)`;
      onCellClick = (cellId) => {
        if (highlightCells.includes(cellId)) dispatch({ type: 'TARGET_TRAP', cellId });
      };
      break;
  }
  return { highlightCells, onCellClick, pulseColor };
}

// ── Current Player Card ───────────────────────────────────
function CurrentPlayerCard({ player, mood }) {
  return (
    <div className="player-card current" style={{'--player-color': player.color}}>
      <div className="ph">
        <span className="swatch"></span>
        {player.name}
        <small>P{player.id.slice(1)}</small>
      </div>
      <div className="row">
        <span>Mood</span>
        <b style={{color: `var(--mood-${mood})`}}>{mood?.toUpperCase()}</b>
      </div>
      <div className="row">
        <span>Knowledge</span>
        <b style={{color: 'var(--gold-bright)'}}>{player.knowledge} <span style={{fontSize: 10, color: 'var(--ink-60)', fontFamily: 'var(--font-mono)'}}>/5</span></b>
      </div>
      <div className="row" style={{flexDirection: 'column', alignItems: 'flex-start', gap: 8}}>
        <span>Experience</span>
        <div className="tokens-mini">
          {MOODS.map(m => (
            <div key={m.id}
                 className={`token-mini ${player.tokens[m.id] ? 'on' : ''}`}
                 style={{'--mood-color': `var(--mood-${m.id})`}}
                 title={m.name} />
          ))}
        </div>
      </div>
      <StatusChips statuses={player.statuses} />
    </div>
  );
}

function StatusChips({ statuses }) {
  const items = [];
  if (statuses.shieldChangeMood) items.push({ label: 'Shield', bad: false });
  if (statuses.shieldTrap) items.push({ label: 'Trap Shield', bad: false });
  if (statuses.trapImmuneTurn) items.push({ label: 'Trap-Immune', bad: false });
  if (statuses.discount) items.push({ label: 'Timing -1', bad: false });
  if (statuses.fakeEscapeArmed) items.push({ label: 'Escape', bad: false });
  if (statuses.fearChainArmed) items.push({ label: 'Fear Chain', bad: false });
  if (statuses.silencedNextTurn) items.push({ label: 'Silenced', bad: true });
  if (statuses.lockNextTurn) items.push({ label: 'Locked', bad: true });
  if (statuses.denyOpenNextTurn) items.push({ label: 'No Escape', bad: true });
  if (statuses.trapped) items.push({ label: 'Trapped', bad: true });
  if (statuses.moveCanceledNextTurn) items.push({ label: 'Reversal', bad: true });
  if (!items.length) return null;
  return (
    <div className="statuses">
      {items.map((s, i) => (
        <span key={i} className={`status-chip ${s.bad ? 'bad' : ''}`}>{s.label}</span>
      ))}
    </div>
  );
}

// ── Opponents strip ───────────────────────────────────────
function OpponentsStrip({ state }) {
  return (
    <div className="opponents-strip">
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.22em',
        textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 2,
      }}>Other Minds</div>
      {state.players.map((p, i) => {
        if (i === state.currentPlayer) return null;
        const tokCount = Object.values(p.tokens).filter(Boolean).length;
        return (
          <div key={p.id} className="opp" style={{'--player-color': p.color}}>
            <span className="swatch"></span>
            <div>
              <b>{p.name}</b>
              <div className="opp-stats">
                <span>K · <b>{p.knowledge}</b></span>
                <span>◊ · <b>{tokCount}/4</b></span>
                <span>♠ · <b>{p.hand.length}</b></span>
              </div>
            </div>
            <div style={{fontSize: 9, color: `var(--mood-${cell(p.pos).sector})`}}>
              {cell(p.pos).sector.slice(0, 3).toUpperCase()}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Action menu (phase-aware) ─────────────────────────────
function ActionMenu({ state, dispatch }) {
  const cur = state.players[state.currentPlayer];
  const curCell = cell(cur.pos);
  const allTokens = Object.values(cur.tokens).every(Boolean);
  const canOpen = allTokens && cur.knowledge >= WIN_KNOWLEDGE;
  const isSilenced = cur.statuses.silencedNextTurn;
  const isLocked = cur.statuses.lockNextTurn;
  const otherPlayers = state.players.map((p, i) => i).filter(i => i !== state.currentPlayer);

  switch (state.phase) {
    case 'awaiting_action':
      return (
        <div className="action-menu">
          <h4>Your Turn</h4>
          <div className="phase">Choose one action: <em>Move</em> (then a follow-up), or <em>Change Mood</em> to rotate.</div>
          <button className="btn" onClick={() => dispatch({ type: 'CHOOSE_MOVE' })}>Move 1 Space</button>
          <button className="btn" onClick={() => dispatch({ type: 'CHANGE_MOOD', dir: 'ccw' })} disabled={isLocked}>⟲ Change Mood</button>
          <button className="btn" onClick={() => dispatch({ type: 'CHANGE_MOOD', dir: 'cw' })} disabled={isLocked}>Change Mood ⟳</button>
        </div>
      );
    case 'awaiting_move':
      return (
        <div className="action-menu">
          <h4>Choose Destination</h4>
          <div className="phase">Click any glowing space in <em>{curCell.sector.toUpperCase()}</em>.</div>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Back</button>
        </div>
      );
    case 'awaiting_postmove':
      return (
        <div className="action-menu">
          <h4>After Move</h4>
          <div className="phase">Choose one follow-up.</div>
          <button className="btn" onClick={() => dispatch({ type: 'CHOOSE_POSTMOVE_DRAW' })}>Draw 1 Thought</button>
          <button className="btn" onClick={() => dispatch({ type: 'CHOOSE_POSTMOVE_ACTIVATE' })} disabled={isSilenced || !cur.hand.length}>
            Activate Thought
          </button>
          <button className="btn" onClick={() => dispatch({ type: 'CHOOSE_POSTMOVE_TRAP' })} disabled={cur.knowledge < 1}>
            Place Trap · 1K
          </button>
          {canOpen && (
            <button className="btn" onClick={() => dispatch({ type: 'CHOOSE_POSTMOVE_OPEN' })}
              style={{borderColor: 'var(--gold-bright)', color: 'var(--gold-bright)', boxShadow: '0 0 24px -4px var(--gold-bright)'}}>
              <span className="dot"></span>Open the MindTrap · 5K
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'END_TURN_SKIP' })}>End Turn</button>
        </div>
      );
    case 'awaiting_trap_placement':
      return (
        <div className="action-menu">
          <h4>Place Trap</h4>
          <div className="phase">Click any glowing space in your Mood.</div>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Back</button>
        </div>
      );
    case 'awaiting_card_select':
      return (
        <div className="action-menu">
          <h4>Activate Thought</h4>
          <div className="phase">Pick a card from your hand below — must match Mood <em>{curCell.sector.toUpperCase()}</em>.</div>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Back</button>
        </div>
      );
    case 'awaiting_target_player': {
      const cardId = state.ctx.activatingCard;
      const card = CARDS_BY_ID[cardId];
      let candidates = otherPlayers;
      if (card.target === 'player_in_mood') {
        candidates = candidates.filter(i => cell(state.players[i].pos).sector === curCell.sector);
      } else if (card.target === 'player_full_tokens') {
        candidates = candidates.filter(i => Object.values(state.players[i].tokens).every(Boolean));
      }
      return (
        <div className="action-menu">
          <h4>{card.name} · Target</h4>
          <div className="phase">{card.text}</div>
          {!candidates.length && <div className="phase" style={{color: 'var(--ink-60)'}}>No valid target.</div>}
          {candidates.map(i => {
            const p = state.players[i];
            return (
              <button key={i} className="btn" style={{borderColor: p.color, color: p.color}}
                      onClick={() => dispatch({ type: 'TARGET_PLAYER', idx: i })}>
                <span style={{width:8,height:8,borderRadius:50,background:p.color,marginRight:6,display:'inline-block'}}></span>
                {p.name}
              </button>
            );
          })}
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Cancel</button>
        </div>
      );
    }
    case 'awaiting_target_direction':
      return (
        <div className="action-menu">
          <h4>Choose Direction</h4>
          <div className="phase">Rotate the target's mind which way?</div>
          <button className="btn" onClick={() => dispatch({ type: 'TARGET_DIRECTION', dir: 'ccw' })}>⟲ Counter-clockwise</button>
          <button className="btn" onClick={() => dispatch({ type: 'TARGET_DIRECTION', dir: 'cw' })}>Clockwise ⟳</button>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Cancel</button>
        </div>
      );
    case 'awaiting_target_cell':
      return (
        <div className="action-menu">
          <h4>Pick a Cell</h4>
          <div className="phase">Click a glowing space on the Wheel.</div>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Cancel</button>
        </div>
      );
    case 'awaiting_target_trap':
      return (
        <div className="action-menu">
          <h4>Pick a Trap</h4>
          <div className="phase">Click a trap in your Mood to shift.</div>
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'CANCEL_ACTION' })}>Cancel</button>
        </div>
      );
  }
  return <div className="action-menu"><h4>Waiting</h4></div>;
}

// ── Hand shelf ────────────────────────────────────────────
function HandShelf({ state, dispatch }) {
  const cur = state.players[state.currentPlayer];
  const curMood = cell(cur.pos).sector;
  const selecting = state.phase === 'awaiting_card_select';

  if (!cur.hand.length) {
    return <div className="hand-shelf"><div className="hand-empty">— Your mind holds no Thoughts. Draw one. —</div></div>;
  }
  const n = cur.hand.length;
  const maxAngle = Math.min(8, 22 / Math.max(1, n));
  const cardSize = n > 5 ? 'sm' : 'normal';
  return (
    <div className="hand-shelf">
      <div className="hand-fan">
        {cur.hand.map((cid, idx) => {
          const card = CARDS_BY_ID[cid];
          const cost = Math.max(0, card.cost - (cur.statuses.discount ? 1 : 0));
          const moodMatch = card.mood === curMood;
          const canAfford = cur.knowledge >= cost;
          const playable = selecting && moodMatch && canAfford;
          const midIndex = (n - 1) / 2;
          const offset = idx - midIndex;
          const angle = offset * maxAngle;
          const liftY = Math.abs(offset) * 2;
          return (
            <div key={`${cid}-${idx}`} style={{
              transform: `rotate(${angle}deg) translateY(${liftY}px)`,
              zIndex: 10 - Math.abs(offset),
            }}>
              <ThoughtCard
                cardId={cid}
                size={cardSize}
                unplayable={selecting && !playable}
                costOverride={cur.statuses.discount && card.cost > 0 ? cost : null}
                onClick={playable ? () => dispatch({ type: 'SELECT_CARD', cardId: cid }) : null}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Game log ──────────────────────────────────────────────
function GameLog({ state }) {
  return (
    <div className="game-log">
      <h5>Chronicle</h5>
      {state.log.slice(0, 14).map((e, i) => (
        <div key={i} className="entry">
          <span className="turn">T{String(e.turn).padStart(2,'0')}</span>
          <span style={e.moodId ? {color: `var(--mood-${e.moodId})`} : {}}>{e.text}</span>
        </div>
      ))}
    </div>
  );
}

// ── Pass overlay ──────────────────────────────────────────
function PassOverlay({ state, onDismiss }) {
  const cur = state.players[state.currentPlayer];
  return (
    <div className="pass-overlay" onClick={onDismiss}>
      <div className="pass-content" style={{'--player-color': cur.color}}>
        <div className="swatch"></div>
        <div className="turn-line">Turn {String(state.turn).padStart(2,'0')} · {cur.name}</div>
        <h2>{cur.name}</h2>
        <p className="hint">Pass the wheel to {cur.name}. Tap anywhere to begin their turn.</p>
        <button className="btn" onClick={onDismiss}><span className="dot"></span>Take the Wheel</button>
      </div>
    </div>
  );
}

// ── Win overlay ───────────────────────────────────────────
function WinOverlay({ state, onRestart }) {
  const winner = state.players[state.winner];
  return (
    <div className="win-overlay">
      <div className="win-content" style={{'--player-color': winner.color}}>
        <div className="crown"></div>
        <div style={{fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase', color: 'var(--gold)'}}>
          The MindTrap Opens
        </div>
        <h2>Victory</h2>
        <div className="winner-name">{winner.name}</div>
        <p style={{maxWidth: 480, color: 'var(--ink-80)', lineHeight: 1.6}}>
          All four Moods experienced. Five Knowledge spent. The Wheel completes — and the Mind opens.
        </p>
        <button className="btn" onClick={onRestart}><span className="dot"></span>Begin Again</button>
      </div>
    </div>
  );
}

// ── Reveal modal (used by Pattern Read / Forced Mistake / Focus / Recall) ──
function RevealModal({ title, subtitle, cardIds, onPick, onCancel }) {
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h3>{title}</h3>
        <div className="modal-sub">{subtitle}</div>
        <div className="modal-grid">
          {cardIds.length === 0 && (
            <div style={{color: 'var(--ink-60)', fontFamily: 'var(--font-mono)', fontSize: 11}}>— Nothing available. —</div>
          )}
          {cardIds.map((cid, i) => (
            <ThoughtCard key={`${cid}-${i}`} cardId={cid} size="normal"
                         onClick={() => onPick(cid)} />
          ))}
        </div>
        <div className="modal-foot">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Online variant — fed by external (Firebase) state + dispatch ──
// Re-uses GameBoard's panes but routes dispatch through the host's action
// queue and hides hands/actions unless mySlot === currentPlayer.
function GameBoardOnline({ state, dispatch, mySlot }) {
  const cur = state.players[state.currentPlayer];
  const curCell = cell(cur.pos);
  const curMood = curCell?.sector;
  const isMyTurn = state.currentPlayer === mySlot;

  // Auto-dismiss the pass overlay for online play: each client just transitions
  // when its state arrives. Whoever's turn it is gets the action menu; others
  // see a waiting screen.
  React.useEffect(() => {
    if (state.phase === 'pass' && isMyTurn) {
      dispatch({ type: 'DISMISS_PASS' });
    }
  }, [state.phase, isMyTurn, dispatch]);

  const { highlightCells, onCellClick, pulseColor } = useBoardInteractions(state, isMyTurn ? dispatch : () => {});
  const markers = state.players.map((p, i) => ({
    cellId: p.pos, color: p.color, label: `P${i+1}`, isCurrent: i === state.currentPlayer,
  }));

  return (
    <div className="game-arena">
      <div className="game-hud">
        <div className="hud-left">
          <span className="hud-item">Turn <b>{String(state.turn).padStart(2, '0')}</b></span>
          <span className="hud-sep"></span>
          <span className="hud-item">Deck <b>{state.deck.length}</b></span>
          <span className="hud-item">Discard <b>{state.discard.length}</b></span>
          <span className="hud-item">Traps <b>{state.traps.length}</b></span>
        </div>
        <div className="hud-center">
          {state.players.map((p, i) => {
            const tokCount = Object.values(p.tokens).filter(Boolean).length;
            const isCur = i === state.currentPlayer;
            return (
              <div key={p.id} className={`opp-pill ${isCur ? 'current' : ''}`}
                   style={{'--player-color': p.color}}>
                <span className="pill-swatch"></span>
                <span className="pill-name">{p.name}{i === mySlot ? ' (you)' : ''}</span>
                <span className="pill-stats">
                  <span>K·<b>{p.knowledge}</b></span>
                  <span>◇·<b>{tokCount}</b></span>
                  <span>♠·<b>{p.hand.length}</b></span>
                </span>
              </div>
            );
          })}
        </div>
        <div className="hud-right">
          <span className="hud-item">Mood <b>{curMood?.toUpperCase()}</b></span>
        </div>
      </div>

      <div className="game-stage">
        <aside className="game-left">
          <CurrentPlayerCard player={state.players[mySlot] || cur} mood={cell((state.players[mySlot] || cur).pos).sector} />
          <GameLog state={state} />
        </aside>
        <div className="game-board">
          <MindWheel
            size={900}
            interactive={isMyTurn}
            currentMood={curMood}
            markers={markers}
            adjacent={isMyTurn ? highlightCells : []}
            traps={state.traps.map(t => t.cellId)}
            onCellClick={isMyTurn ? onCellClick : null}
            pulseColor={pulseColor}
          />
        </div>
        <aside className="game-right">
          {isMyTurn
            ? <ActionMenu state={state} dispatch={dispatch} />
            : <WaitingPanel currentName={cur.name} />}
        </aside>
      </div>

      <HandShelfOnline state={state} dispatch={dispatch} mySlot={mySlot} isMyTurn={isMyTurn} />
    </div>
  );
}

function WaitingPanel({ currentName }) {
  return (
    <div className="action-menu">
      <h4>Waiting</h4>
      <div className="phase">It's <em>{currentName}</em>'s turn. The Wheel is theirs.</div>
      <div style={{marginTop: 10, color: 'var(--ink-60)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.18em'}}>
        Live · synced
      </div>
    </div>
  );
}

// Hand shelf for online play: each client only sees its OWN hand.
function HandShelfOnline({ state, dispatch, mySlot, isMyTurn }) {
  const me = state.players[mySlot];
  if (!me) return null;
  const myMood = cell(me.pos).sector;
  const selecting = state.phase === 'awaiting_card_select' && isMyTurn;

  if (!me.hand.length) {
    return <div className="hand-shelf"><div className="hand-empty">— Your mind holds no Thoughts. Draw one when your turn comes. —</div></div>;
  }
  const n = me.hand.length;
  const maxAngle = Math.min(8, 22 / Math.max(1, n));
  const cardSize = n > 5 ? 'sm' : 'normal';
  return (
    <div className="hand-shelf">
      <div className="hand-fan">
        {me.hand.map((cid, idx) => {
          const card = CARDS_BY_ID[cid];
          const cost = Math.max(0, card.cost - (me.statuses.discount ? 1 : 0));
          const moodMatch = card.mood === myMood;
          const canAfford = me.knowledge >= cost;
          const playable = selecting && moodMatch && canAfford;
          const midIndex = (n - 1) / 2;
          const offset = idx - midIndex;
          const angle = offset * maxAngle;
          const liftY = Math.abs(offset) * 2;
          return (
            <div key={`${cid}-${idx}`} style={{
              transform: `rotate(${angle}deg) translateY(${liftY}px)`,
              zIndex: 10 - Math.abs(offset),
            }}>
              <ThoughtCard
                cardId={cid}
                size={cardSize}
                unplayable={selecting && !playable}
                costOverride={me.statuses.discount && card.cost > 0 ? cost : null}
                onClick={playable ? () => dispatch({ type: 'SELECT_CARD', cardId: cid }) : null}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

Object.assign(window, {
  Play, FullGame, GameSetup, GameBoard, CurrentPlayerCard, OpponentsStrip,
  ActionMenu, HandShelf, GameLog, PassOverlay, WinOverlay, RevealModal,
  GameBoardOnline, HandShelfOnline, WaitingPanel,
});
