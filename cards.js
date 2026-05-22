// cards.js — Thought Card data (24 cards)
// All cards are shared in one deck. Mood-gated activation; cost paid in Knowledge.
// Loadable in both browser (populates window globals) and Node (ESM exports).

const CARDS = [
  // ── LOGIC — cost 0 ─────────────────────────────────────────
  { id: 'L1', mood: 'logic', cost: 0, name: 'Pattern Read',
    text: 'Look at the top 2 Thoughts. Keep 1; discard the other.',
    short: 'Peek 2, keep 1.', target: 'self', weight: 2 },
  { id: 'L2', mood: 'logic', cost: 0, name: 'Mind Equation',
    text: '+2 Knowledge if any opponent has more Knowledge than you.',
    short: '+2 K if behind.', target: 'self', weight: 3 },
  { id: 'L3', mood: 'logic', cost: 0, name: 'Focus Plan',
    text: 'Draw 1 Thought, then discard 1 from hand.',
    short: 'Draw 1, discard 1.', target: 'self_then_discard', weight: 1 },
  { id: 'L4', mood: 'logic', cost: 0, name: 'Perfect Timing',
    text: 'Your next Thought activation costs 1 less Knowledge.',
    short: 'Next card −1 K.', target: 'self', weight: 3 },
  { id: 'L5', mood: 'logic', cost: 0, name: 'Reason Wall',
    text: 'Shield: cancels the next forced Change Mood against you.',
    short: 'Block 1 forced rotate.', target: 'self', weight: 3 },
  { id: 'L6', mood: 'logic', cost: 0, name: 'Clear Path',
    text: 'Ignore traps in your current Mood for this turn.',
    short: 'Trap-immune this turn.', target: 'self', weight: 2 },

  // ── ILLUSION — cost 2 ─────────────────────────────────────
  { id: 'I1', mood: 'illusion', cost: 2, name: 'Mind Twist',
    text: 'Force another player to Change Mood (you pick the direction).',
    short: 'Force rotate target.', target: 'player_and_direction', weight: 4 },
  { id: 'I2', mood: 'illusion', cost: 2, name: 'Mirror Step',
    text: 'Jump to the mirrored space in your current Mood, if empty.',
    short: 'Mirror within Mood.', target: 'self', weight: 3 },
  { id: 'I3', mood: 'illusion', cost: 2, name: 'Phantom Path',
    text: 'Ignore traps for this turn.',
    short: 'Trap-immune this turn.', target: 'self', weight: 3 },
  { id: 'I4', mood: 'illusion', cost: 2, name: 'Fake Escape',
    text: 'Armed: when next targeted by a Thought, slip 1 space.',
    short: 'Auto-dodge next hit.', target: 'self', weight: 4 },
  { id: 'I5', mood: 'illusion', cost: 2, name: 'Confuse',
    text: 'Choose a player. They cannot activate Thoughts next turn.',
    short: 'Silence target.', target: 'player', weight: 4 },
  { id: 'I6', mood: 'illusion', cost: 2, name: 'False Direction',
    text: 'Move to another empty space at the same level in your Mood.',
    short: 'Slide along level.', target: 'self', weight: 3 },

  // ── FEAR — cost 1 ─────────────────────────────────────────
  { id: 'F1', mood: 'fear', cost: 1, name: 'Panic Push',
    text: 'Push another player 1 space inside their current Mood.',
    short: 'Push target 1 cell.', target: 'player_and_cell', weight: 3 },
  { id: 'F2', mood: 'fear', cost: 1, name: 'Terror Lock',
    text: 'A player in your Mood cannot Change Mood next turn.',
    short: 'Lock target in Mood.', target: 'player_in_mood', weight: 3 },
  { id: 'F3', mood: 'fear', cost: 1, name: 'No Escape',
    text: 'A player with all 4 tokens cannot Open the MindTrap next turn.',
    short: 'Deny next win.', target: 'player_full_tokens', weight: 4 },
  { id: 'F4', mood: 'fear', cost: 1, name: 'Forced Mistake',
    text: 'Reveal 2 random cards from a player; you discard 1.',
    short: 'Discard from target.', target: 'player', weight: 3 },
  { id: 'F5', mood: 'fear', cost: 1, name: 'Trap Shift',
    text: 'Move 1 trap to another cell in the same Mood.',
    short: 'Move a trap.', target: 'trap_and_cell', weight: 3 },
  { id: 'F6', mood: 'fear', cost: 1, name: 'Fear Chain',
    text: 'Until your next turn: trap triggers cost +1 Knowledge.',
    short: 'Trap punish +1 K.', target: 'self', weight: 2 },

  // ── MEMORY — cost 0 ───────────────────────────────────────
  { id: 'M1', mood: 'memory', cost: 0, name: 'Recall',
    text: 'Take 1 Logic or Memory Thought from the discard pile.',
    short: 'Recover from discard.', target: 'discard_pick', weight: 3 },
  { id: 'M2', mood: 'memory', cost: 0, name: 'Refuse Control',
    text: 'Shield: cancels the next forced Change Mood against you.',
    short: 'Block 1 forced rotate.', target: 'self', weight: 3 },
  { id: 'M3', mood: 'memory', cost: 0, name: 'Old Knowledge',
    text: '+1 Knowledge per Mood Token you have. Max +3.',
    short: '+K per token.', target: 'self', weight: 3 },
  { id: 'M4', mood: 'memory', cost: 0, name: 'Second Thought',
    text: 'Draw 1 Thought. End your turn — no other action.',
    short: 'Draw, end turn.', target: 'self', weight: 2 },
  { id: 'M5', mood: 'memory', cost: 0, name: 'Memory Shield',
    text: 'Shield: ignore the next trap that would affect you.',
    short: 'Block next trap.', target: 'self', weight: 3 },
  { id: 'M6', mood: 'memory', cost: 0, name: 'Calm Mind',
    text: 'Remove Trapped from yourself, or +1 Knowledge if not Trapped.',
    short: 'Clear / +1 K.', target: 'self', weight: 2 },
];

const CARDS_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

// Trap effects — applied when a piece enters a trap cell
const TRAP_EFFECTS = [
  { id: 't_lose_k', name: 'Erosion',        text: '−1 Knowledge.' },
  { id: 't_discard', name: 'Forgotten',     text: 'Discard a random Thought.' },
  { id: 't_trapped', name: 'Snare',         text: 'You are Trapped. Skip next turn.' },
  { id: 't_back',    name: 'Reversal',      text: 'You stay, but your next move is canceled.' },
  { id: 't_lock',    name: 'Anchor',        text: 'You cannot Change Mood next turn.' },
];

function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck() {
  // 1 of each card by default; total 24
  return shuffle(CARDS.map(c => c.id));
}

const __G_CARDS = typeof window !== 'undefined' ? window : globalThis;
Object.assign(__G_CARDS, { CARDS, CARDS_BY_ID, TRAP_EFFECTS, shuffle, buildDeck });

export { CARDS, CARDS_BY_ID, TRAP_EFFECTS, shuffle, buildDeck };
