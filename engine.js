// engine.js — Game reducer + state machine for MindTrap.
// Includes both the action reducer and the per-card effects (applyOrPrompt).
// Loadable in both browser (as <script type="module">) and Node (ESM).
// Side-effect: populates a few window globals on load so the Babel-compiled
// JSX (which executes in a classic-script scope) can still see them.

import {
  ALL_CELLS, CELL_BY_ID, neighborsOf, changeMoodTarget,
  CELLS_PER_SECTOR, LEVELS,
} from './wheel-geometry.js';
import { CARDS, CARDS_BY_ID, TRAP_EFFECTS, shuffle, buildDeck } from './cards.js';

// ── Helpers ─────────────────────────────────────────────────
const ORDER = ['logic', 'illusion', 'fear', 'memory']; // clockwise
const PLAYER_COLORS = ['#e6c275', '#9b8aff', '#ff8a72', '#7ee0a0']; // P1=gold, P2=violet, P3=crimson-warm, P4=emerald-bright
const STARTING_KNOWLEDGE = 2;
const STARTING_HAND_SIZE = 2;
const MAX_HAND = 6;
const WIN_KNOWLEDGE = 5;

function clone(s) { return structuredClone(s); }

function freshStatuses() {
  return {
    shieldChangeMood: false, // Reason Wall / Refuse Control
    shieldTrap: false,       // Memory Shield (one-shot, expires at next turn-start)
    shieldTrapExpiryTurn: null, // turn number after which shieldTrap clears
    trapImmuneTurn: false,   // Clear Path / Phantom Path (this turn)
    discount: false,         // Perfect Timing (next activation -1)
    discountExpiryTurn: null,// spec: "lasts until end of your next turn" — clears at start of turn AFTER that
    fakeEscapeArmed: false,  // Fake Escape
    fearChainArmed: false,   // Fear Chain (this turn — punishes trap triggers)
    silencedNextTurn: false, // Confuse (set on target)
    lockNextTurn: false,     // Terror Lock (set on target)
    denyOpenNextTurn: false, // No Escape (set on target)
    trapped: false,          // Snare trap effect / direct trapped
    moveCanceledNextTurn: false, // Reversal trap effect
  };
}

// Starting positions: one cell per sector, level 2, angular 1
function startingPos(moodId) {
  return `${moodId}-2-1`;
}

// Initialize new game
// Spec-mandated starting moods. 2P puts the two players on opposite poles
// (Logic vs Fear) so they aren't immediately on top of each other. 4P fills
// every mood. 3P spreads three of the four; choosing Logic/Illusion/Fear
// keeps movement options open since the spec doesn't pin 3P starts.
const STARTING_MOODS_BY_COUNT = {
  2: ['logic', 'fear'],
  3: ['logic', 'illusion', 'fear'],
  4: ['logic', 'illusion', 'fear', 'memory'],
};

function initialGame(numPlayers, names) {
  const deck = buildDeck();
  const players = [];
  const startMoods = STARTING_MOODS_BY_COUNT[numPlayers] || ORDER.slice(0, numPlayers);
  for (let i = 0; i < numPlayers; i++) {
    const startMood = startMoods[i];
    const tokens = { logic: false, illusion: false, fear: false, memory: false };
    tokens[startMood] = true; // gain starting Mood's token immediately
    players.push({
      id: `P${i + 1}`,
      name: names?.[i] || `Player ${i + 1}`,
      color: PLAYER_COLORS[i],
      startMood,
      pos: startingPos(startMood),
      knowledge: STARTING_KNOWLEDGE,
      tokens,
      hand: deck.splice(0, STARTING_HAND_SIZE),
      statuses: freshStatuses(),
    });
  }
  return {
    phase: 'pass', // show pass-device intro for P1's turn
    players,
    currentPlayer: 0,
    turn: 1,
    deck,
    discard: [],
    traps: [],
    log: [{ turn: 1, player: -1, text: 'The Wheel begins. Four Moods. One mind to open.', moodId: 'logic' }],
    winner: null,
    ctx: {},
    pendingReveal: null, // for Forced Mistake / Pattern Read modals
  };
}

// ── Geometry helpers (use globals from wheel.jsx) ──────────
function cell(id) { return CELL_BY_ID[id]; }
function cellsInSector(sectorId) {
  return ALL_CELLS.filter(c => c.sector === sectorId);
}
function isCellOccupied(state, cellId) {
  return state.players.some(p => p.pos === cellId);
}
function emptyAdjacent(state, cellId) {
  return neighborsOf(cellId).filter(id => !isCellOccupied(state, id));
}
// "Mirror" within sector: angular flipped, level flipped (point reflection through sector mid)
function mirrorCellInSector(cellId) {
  const c = cell(cellId);
  if (!c) return null;
  const newAng = (CELLS_PER_SECTOR - 1) - c.angular;
  const newLvl = (LEVELS - 1) - c.level;
  return `${c.sector}-${newLvl}-${newAng}`;
}
// "Same level, different angular cell in current sector"
function sameLevelCellsInSector(cellId) {
  const c = cell(cellId);
  if (!c) return [];
  return Array.from({length: CELLS_PER_SECTOR}, (_, i) => `${c.sector}-${c.level}-${i}`)
    .filter(id => id !== cellId);
}
function rotateCell(cellId, dir /* 'cw' | 'ccw' */) {
  return changeMoodTarget(cellId, dir);
}

// ── Logging ────────────────────────────────────────────────
function log(state, text, moodId, playerIdx = state.currentPlayer) {
  state.log.unshift({ turn: state.turn, player: playerIdx, text, moodId });
  if (state.log.length > 50) state.log.pop();
}

// ── Trap handling ──────────────────────────────────────────
function randTrapEffect() {
  return TRAP_EFFECTS[Math.floor(Math.random() * TRAP_EFFECTS.length)];
}
// Returns true if the trap was triggered (and removed)
function maybeTriggerTrap(state, playerIdx, cellId) {
  const trapIdx = state.traps.findIndex(t => t.cellId === cellId);
  if (trapIdx === -1) return false;
  const trap = state.traps[trapIdx];
  const p = state.players[playerIdx];
  // Shields
  if (p.statuses.trapImmuneTurn || p.statuses.shieldTrap) {
    if (p.statuses.shieldTrap) {
      p.statuses.shieldTrap = false;
      p.statuses.shieldTrapExpiryTurn = null;
    }
    log(state, `${p.name} ignores a trap.`, 'memory', playerIdx);
    state.traps.splice(trapIdx, 1);
    return true;
  }
  // Apply
  state.traps.splice(trapIdx, 1);
  switch (trap.effectId) {
    case 't_lose_k':
      p.knowledge = Math.max(0, p.knowledge - 1);
      log(state, `${p.name} triggers Erosion. −1 K.`, 'fear', playerIdx);
      break;
    case 't_discard':
      if (p.hand.length) {
        const idx = Math.floor(Math.random() * p.hand.length);
        const [cid] = p.hand.splice(idx, 1);
        state.discard.unshift(cid);
        log(state, `${p.name} triggers Forgotten. Discards ${CARDS_BY_ID[cid].name}.`, 'fear', playerIdx);
      } else log(state, `${p.name} triggers Forgotten — but holds no Thoughts.`, 'fear', playerIdx);
      break;
    case 't_trapped':
      p.statuses.trapped = true;
      log(state, `${p.name} is Snared. Will skip next turn.`, 'fear', playerIdx);
      break;
    case 't_back':
      p.statuses.moveCanceledNextTurn = true;
      log(state, `${p.name} feels Reversal. Next move canceled.`, 'fear', playerIdx);
      break;
    case 't_lock':
      p.statuses.lockNextTurn = true;
      log(state, `${p.name} is Anchored. Cannot Change Mood next turn.`, 'fear', playerIdx);
      break;
  }
  // Fear Chain — every other player with it active triggers +1 K loss
  for (let i = 0; i < state.players.length; i++) {
    if (i === playerIdx) continue;
    if (state.players[i].statuses.fearChainArmed) {
      p.knowledge = Math.max(0, p.knowledge - 1);
      log(state, `Fear Chain bites. ${p.name} loses another K.`, 'fear', playerIdx);
    }
  }
  return true;
}

function checkTokenGain(state, playerIdx, oldSector, newSector) {
  if (oldSector === newSector) return;
  const p = state.players[playerIdx];
  if (!p.tokens[newSector]) {
    p.tokens[newSector] = true;
    log(state, `${p.name} enters ${newSector.toUpperCase()}. Experience token acquired.`, newSector, playerIdx);
  }
}

// ── Deck handling ──────────────────────────────────────────
function drawCard(state, playerIdx) {
  const p = state.players[playerIdx];
  if (p.hand.length >= MAX_HAND) {
    log(state, `${p.name}'s mind is full.`, null, playerIdx);
    return null;
  }
  if (!state.deck.length) {
    // Recycle discard
    if (!state.discard.length) {
      log(state, `The Thought Deck is empty.`, null, playerIdx);
      return null;
    }
    state.deck = shuffle(state.discard);
    state.discard = [];
    log(state, `The Thought Deck reshuffles.`, null, playerIdx);
  }
  const cid = state.deck.shift();
  p.hand.push(cid);
  return cid;
}

function discardCard(state, playerIdx, cardId) {
  const p = state.players[playerIdx];
  const idx = p.hand.indexOf(cardId);
  if (idx === -1) return false;
  p.hand.splice(idx, 1);
  state.discard.unshift(cardId);
  return true;
}

// ── Turn flow ──────────────────────────────────────────────
function advanceTurn(state) {
  let next = (state.currentPlayer + 1) % state.players.length;
  // Skip Trapped players (they skip ONE turn)
  for (let safety = 0; safety < state.players.length * 2; safety++) {
    const np = state.players[next];
    if (np.statuses.trapped) {
      log(state, `${np.name} is Trapped — skip turn.`, 'fear', next);
      np.statuses.trapped = false; // resolves after the skipped turn
      next = (next + 1) % state.players.length;
      continue;
    }
    break;
  }
  state.currentPlayer = next;
  if (next === 0) state.turn += 1;
  // Decay "next turn" buffs/debuffs entering this player's turn
  const p = state.players[next];
  // Reset per-turn flags that auto-expire
  p.statuses.trapImmuneTurn = false;
  p.statuses.fearChainArmed = false;
  // Memory Shield expires at the start of the setter's next turn (spec).
  if (p.statuses.shieldTrap && p.statuses.shieldTrapExpiryTurn !== null
      && state.turn >= p.statuses.shieldTrapExpiryTurn) {
    p.statuses.shieldTrap = false;
    p.statuses.shieldTrapExpiryTurn = null;
  }
  // Perfect Timing discount expires at end of the player's next turn — i.e.
  // when they start the turn AFTER that, with the discount still unused.
  if (p.statuses.discount && p.statuses.discountExpiryTurn !== null
      && state.turn > p.statuses.discountExpiryTurn) {
    p.statuses.discount = false;
    p.statuses.discountExpiryTurn = null;
  }
  state.phase = 'pass';
}

// Begin the current player's turn after the pass-device screen
function beginActionPhase(state) {
  state.phase = 'awaiting_action';
}

// ── Forced movement helpers (for card effects targeting others)
function forceChangeMood(state, victimIdx, dir) {
  const v = state.players[victimIdx];
  // Shields cancel
  if (v.statuses.shieldChangeMood) {
    v.statuses.shieldChangeMood = false;
    log(state, `${v.name}'s shield deflects the rotation.`, 'memory', victimIdx);
    return false;
  }
  const target = rotateCell(v.pos, dir);
  if (!target || isCellOccupied(state, target)) {
    log(state, `${v.name} could not be rotated — destination blocked.`, 'illusion', victimIdx);
    return false;
  }
  const oldSector = cell(v.pos).sector;
  v.pos = target;
  const newSector = cell(target).sector;
  log(state, `${v.name} is Twisted into ${newSector.toUpperCase()}.`, 'illusion', victimIdx);
  checkTokenGain(state, victimIdx, oldSector, newSector);
  maybeTriggerTrap(state, victimIdx, target);
  return true;
}

// ── Reducer ─────────────────────────────────────────────────
function reducer(state, action) {
  if (action.type === 'RESET') return null;
  if (action.type === 'SETUP_GAME') {
    return initialGame(action.numPlayers, action.names);
  }
  if (!state) return state;

  const s = clone(state);
  const cur = () => s.players[s.currentPlayer];

  switch (action.type) {
    case 'DISMISS_PASS': {
      beginActionPhase(s);
      return s;
    }

    case 'CHOOSE_MOVE': {
      s.phase = 'awaiting_move';
      return s;
    }

    case 'MOVE_TO': {
      const p = cur();
      // Reversal trap effect: move canceled
      if (p.statuses.moveCanceledNextTurn) {
        p.statuses.moveCanceledNextTurn = false;
        log(s, `${p.name}'s move is annulled by Reversal.`);
        s.phase = 'awaiting_postmove';
        return s;
      }
      const adj = neighborsOf(p.pos);
      if (!adj.includes(action.cellId)) return state;
      if (isCellOccupied(s, action.cellId)) return state;
      const oldSector = cell(p.pos).sector;
      p.pos = action.cellId;
      const newSector = cell(action.cellId).sector;
      checkTokenGain(s, s.currentPlayer, oldSector, newSector);
      maybeTriggerTrap(s, s.currentPlayer, action.cellId);
      s.phase = 'awaiting_postmove';
      return s;
    }

    case 'CHANGE_MOOD': {
      const p = cur();
      if (p.statuses.lockNextTurn) {
        p.statuses.lockNextTurn = false;
        log(s, `${p.name} is Anchored — cannot Change Mood.`);
        return s;
      }
      const target = rotateCell(p.pos, action.dir);
      if (!target || isCellOccupied(s, target)) {
        log(s, `Destination is blocked.`);
        return s;
      }
      const oldSector = cell(p.pos).sector;
      p.pos = target;
      const newSector = cell(target).sector;
      log(s, `${p.name} Changes Mood: ${oldSector.toUpperCase()} → ${newSector.toUpperCase()}.`, newSector);
      checkTokenGain(s, s.currentPlayer, oldSector, newSector);
      maybeTriggerTrap(s, s.currentPlayer, target);
      advanceTurn(s);
      return s;
    }

    case 'CHOOSE_POSTMOVE_DRAW': {
      const c = drawCard(s, s.currentPlayer);
      if (c) log(s, `${cur().name} draws a Thought.`);
      advanceTurn(s);
      return s;
    }

    case 'CHOOSE_POSTMOVE_ACTIVATE': {
      const p = cur();
      if (p.statuses.silencedNextTurn) {
        p.statuses.silencedNextTurn = false;
        log(s, `${p.name} is Confused — cannot activate.`);
        return s;
      }
      s.phase = 'awaiting_card_select';
      return s;
    }

    case 'CHOOSE_POSTMOVE_TRAP': {
      const p = cur();
      if (p.knowledge < 1) { log(s, `Insufficient Knowledge for a trap.`); return s; }
      s.phase = 'awaiting_trap_placement';
      return s;
    }

    case 'CHOOSE_POSTMOVE_OPEN': {
      const p = cur();
      if (p.statuses.denyOpenNextTurn) {
        p.statuses.denyOpenNextTurn = false;
        log(s, `${p.name} cannot Open — No Escape was set.`);
        return s;
      }
      const all = Object.values(p.tokens).every(Boolean);
      if (!all || p.knowledge < WIN_KNOWLEDGE) { log(s, `Not eligible to Open.`); return s; }
      p.knowledge -= WIN_KNOWLEDGE;
      s.winner = s.currentPlayer;
      s.phase = 'won';
      log(s, `${p.name} OPENS THE MINDTRAP. The Wheel completes.`, null);
      return s;
    }

    case 'PLACE_TRAP_AT': {
      const p = cur();
      if (p.knowledge < 1) return state;
      const c = cell(action.cellId);
      if (!c || c.sector !== cell(p.pos).sector) return state;
      // Don't allow on existing trap or on a player
      if (s.traps.some(t => t.cellId === action.cellId)) return state;
      if (isCellOccupied(s, action.cellId)) return state;
      p.knowledge -= 1;
      s.traps.push({ cellId: action.cellId, effectId: randTrapEffect().id });
      log(s, `${p.name} sets a trap in ${c.sector.toUpperCase()}.`, c.sector);
      advanceTurn(s);
      return s;
    }

    case 'END_TURN_SKIP': {
      log(s, `${cur().name} ends turn.`);
      advanceTurn(s);
      return s;
    }

    case 'CANCEL_ACTION': {
      // Back out of subselection — return to post-move or action phase
      s.ctx = {};
      s.pendingReveal = null;
      if (['awaiting_move', 'awaiting_action'].includes(state.phase)) {
        s.phase = 'awaiting_action';
      } else {
        s.phase = 'awaiting_postmove';
      }
      return s;
    }

    case 'SELECT_CARD': {
      const p = cur();
      const card = CARDS_BY_ID[action.cardId];
      if (!card || !p.hand.includes(action.cardId)) return state;
      // Mood gate
      if (cell(p.pos).sector !== card.mood) {
        log(s, `Your Mood does not match ${card.name}.`);
        return s;
      }
      const cost = Math.max(0, card.cost - (p.statuses.discount ? 1 : 0));
      if (p.knowledge < cost) { log(s, `Need ${cost} K for ${card.name}.`); return s; }
      // Begin targeting
      s.ctx = { activatingCard: action.cardId, paidCost: cost };
      return applyOrPrompt(s);
    }

    case 'TARGET_PLAYER': {
      s.ctx.targetPlayer = action.idx;
      return applyOrPrompt(s);
    }
    case 'TARGET_DIRECTION': {
      s.ctx.direction = action.dir;
      return applyOrPrompt(s);
    }
    case 'TARGET_CELL': {
      s.ctx.targetCell = action.cellId;
      return applyOrPrompt(s);
    }
    case 'TARGET_TRAP': {
      s.ctx.trapCell = action.cellId;
      return applyOrPrompt(s);
    }
    case 'DISCARD_PICK': {
      s.ctx.discardPick = action.cardId;
      return applyOrPrompt(s);
    }
    case 'SELF_DISCARD_PICK': {
      s.ctx.selfDiscardPick = action.cardId;
      return applyOrPrompt(s);
    }
    case 'REVEALED_PICK': {
      s.ctx.revealedPick = action.cardId;
      return applyOrPrompt(s);
    }
    case 'PATTERN_KEEP': {
      s.ctx.patternKeep = action.cardId;
      return applyOrPrompt(s);
    }
  }
  return state;
}
function payCardAndDiscard(s) {
  const p = s.players[s.currentPlayer];
  const cardId = s.ctx.activatingCard;
  const cost = s.ctx.paidCost ?? 0;
  p.knowledge = Math.max(0, p.knowledge - cost);
  // Perfect Timing applies once and is then consumed. The expiry window in
  // advanceTurn only clears UNUSED discounts.
  if (p.statuses.discount) {
    p.statuses.discount = false;
    p.statuses.discountExpiryTurn = null;
  }
  const i = p.hand.indexOf(cardId);
  if (i !== -1) p.hand.splice(i, 1);
  s.discard.unshift(cardId);
}

function finishCardAndEndTurn(s, logText, moodId) {
  if (logText) log(s, logText, moodId);
  s.ctx = {};
  s.pendingReveal = null;
  advanceTurn(s);
  return s;
}

// Decide what to do given the current ctx state for the activating card.
function applyOrPrompt(s) {
  const card = CARDS_BY_ID[s.ctx.activatingCard];
  if (!card) return s;
  const me = s.players[s.currentPlayer];

  // ── LOGIC ─────────────────────────────────────────────
  if (card.id === 'L1') { // Pattern Read
    if (!s.pendingReveal) {
      // Reveal top 2 of deck
      if (!s.deck.length && s.discard.length) { s.deck = shuffle(s.discard); s.discard = []; }
      const top = s.deck.slice(0, 2);
      if (top.length < 2 && s.discard.length) {
        s.deck = top.concat(shuffle(s.discard));
        s.discard = [];
      }
      const revealed = s.deck.slice(0, 2);
      if (!revealed.length) { payCardAndDiscard(s); return finishCardAndEndTurn(s, `Pattern Read — but the deck is empty.`, 'logic'); }
      s.pendingReveal = { kind: 'pattern_read', revealed };
      s.phase = 'awaiting_revealed_pick';
      return s;
    }
    if (s.ctx.patternKeep) {
      const { revealed } = s.pendingReveal;
      const keep = s.ctx.patternKeep;
      const other = revealed.find(id => id !== keep);
      // Remove both from deck top
      s.deck.splice(0, revealed.length);
      // Add keep to hand
      me.hand.push(keep);
      // Spec: "put the other back on top or discard it." Default to putting
      // back on top — discarding info is the strictly worse option in nearly
      // every situation, so this matches what a player would actually choose.
      if (other) s.deck.unshift(other);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, `Pattern Read: ${me.name} keeps ${CARDS_BY_ID[keep].name}.`, 'logic');
    }
    return s;
  }

  if (card.id === 'L2') { // Mind Equation
    const anyAhead = s.players.some((p, i) => i !== s.currentPlayer && p.knowledge > me.knowledge);
    if (anyAhead) me.knowledge += 2;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s,
      anyAhead ? `Mind Equation: ${me.name} +2 K.` : `Mind Equation has no effect — ${me.name} already leads.`,
      'logic');
  }

  if (card.id === 'L3') { // Focus Plan — draw 1, then discard 1
    if (!s.ctx.drewExtra) {
      const cid = drawCard(s, s.currentPlayer);
      s.ctx.drewExtra = cid || true;
      if (me.hand.length === 0) {
        payCardAndDiscard(s);
        return finishCardAndEndTurn(s, `Focus Plan: drew, nothing to discard.`, 'logic');
      }
      s.phase = 'awaiting_self_discard';
      return s;
    }
    if (s.ctx.selfDiscardPick) {
      discardCard(s, s.currentPlayer, s.ctx.selfDiscardPick);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, `Focus Plan: ${me.name} discards a Thought.`, 'logic');
    }
    return s;
  }

  if (card.id === 'L4') { // Perfect Timing
    // Pay first — otherwise payCardAndDiscard sees the just-armed discount
    // and clears it as if Perfect Timing itself were the discounted card.
    payCardAndDiscard(s);
    me.statuses.discount = true;
    // Spec: "lasts until the end of your next turn." advanceTurn clears
    // unused discount when the player starts the turn AFTER their next.
    me.statuses.discountExpiryTurn = s.turn + 1;
    return finishCardAndEndTurn(s, `Perfect Timing armed. Next Thought −1 K (expires end of next turn).`, 'logic');
  }

  if (card.id === 'L5') { // Reason Wall
    me.statuses.shieldChangeMood = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `Reason Wall raised.`, 'logic');
  }

  if (card.id === 'L6') { // Clear Path
    me.statuses.trapImmuneTurn = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} sees a Clear Path. Traps ignored this turn.`, 'logic');
  }

  // ── ILLUSION ──────────────────────────────────────────
  if (card.id === 'I1') { // Mind Twist
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    if (!s.ctx.direction) { s.phase = 'awaiting_target_direction'; return s; }
    payCardAndDiscard(s);
    forceChangeMood(s, s.ctx.targetPlayer, s.ctx.direction);
    return finishCardAndEndTurn(s, null);
  }

  if (card.id === 'I2') { // Mirror Step
    const target = mirrorCellInSector(me.pos);
    if (!target || isCellOccupied(s, target)) {
      log(s, `Mirror Step: the mirrored space is blocked.`, 'illusion');
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    const oldS = cell(me.pos).sector;
    me.pos = target;
    checkTokenGain(s, s.currentPlayer, oldS, cell(target).sector);
    maybeTriggerTrap(s, s.currentPlayer, target);
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} mirrors across.`, 'illusion');
  }

  if (card.id === 'I3') { // Phantom Path (same effect as Clear Path here)
    me.statuses.trapImmuneTurn = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `Phantom Path: traps ignored this turn.`, 'illusion');
  }

  if (card.id === 'I4') { // Fake Escape
    me.statuses.fakeEscapeArmed = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `Fake Escape armed.`, 'illusion');
  }

  if (card.id === 'I5') { // Confuse
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    const t = s.players[s.ctx.targetPlayer];
    // Fake Escape reactive
    if (t.statuses.fakeEscapeArmed) {
      t.statuses.fakeEscapeArmed = false;
      const adj = emptyAdjacent(s, t.pos);
      if (adj.length) {
        const dest = adj[Math.floor(Math.random() * adj.length)];
        const oldS = cell(t.pos).sector;
        t.pos = dest;
        checkTokenGain(s, s.ctx.targetPlayer, oldS, cell(dest).sector);
        log(s, `${t.name} slips away with Fake Escape.`, 'illusion', s.ctx.targetPlayer);
      }
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, `Confuse dissolves into mist.`, 'illusion');
    }
    t.statuses.silencedNextTurn = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${t.name} is Confused. Cannot activate next turn.`, 'illusion');
  }

  if (card.id === 'I6') { // False Direction — same-level move within sector
    const options = sameLevelCellsInSector(me.pos).filter(id => !isCellOccupied(s, id));
    if (!options.length) {
      log(s, `False Direction: no available cell.`, 'illusion');
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    if (!s.ctx.targetCell) {
      s.ctx.targetMode = 'same_level';
      s.phase = 'awaiting_target_cell';
      return s;
    }
    if (!options.includes(s.ctx.targetCell)) return s;
    const oldS = cell(me.pos).sector;
    me.pos = s.ctx.targetCell;
    checkTokenGain(s, s.currentPlayer, oldS, cell(s.ctx.targetCell).sector);
    maybeTriggerTrap(s, s.currentPlayer, s.ctx.targetCell);
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} takes a False Direction.`, 'illusion');
  }

  // ── FEAR ──────────────────────────────────────────────
  if (card.id === 'F1') { // Panic Push
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    const t = s.players[s.ctx.targetPlayer];
    const options = emptyAdjacent(s, t.pos).filter(id => cell(id).sector === cell(t.pos).sector);
    if (!options.length) {
      log(s, `Panic Push: no space to push ${t.name}.`, 'fear', s.ctx.targetPlayer);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    if (!s.ctx.targetCell) {
      s.ctx.targetMode = 'push_dest';
      s.ctx.pushOptions = options;
      s.phase = 'awaiting_target_cell';
      return s;
    }
    if (!options.includes(s.ctx.targetCell)) return s;
    // Reactive dodge
    if (t.statuses.fakeEscapeArmed) {
      t.statuses.fakeEscapeArmed = false;
      log(s, `${t.name} dodges with Fake Escape.`, 'illusion', s.ctx.targetPlayer);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    const oldS = cell(t.pos).sector;
    t.pos = s.ctx.targetCell;
    checkTokenGain(s, s.ctx.targetPlayer, oldS, cell(s.ctx.targetCell).sector);
    maybeTriggerTrap(s, s.ctx.targetPlayer, s.ctx.targetCell);
    log(s, `${t.name} is Pushed.`, 'fear', s.ctx.targetPlayer);
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, null);
  }

  if (card.id === 'F2') { // Terror Lock
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    const t = s.players[s.ctx.targetPlayer];
    if (cell(t.pos).sector !== cell(me.pos).sector) {
      log(s, `${t.name} is not in your Mood.`, 'fear', s.ctx.targetPlayer);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    t.statuses.lockNextTurn = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${t.name} is Terror-Locked.`, 'fear');
  }

  if (card.id === 'F3') { // No Escape
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    const t = s.players[s.ctx.targetPlayer];
    const allTokens = Object.values(t.tokens).every(Boolean);
    if (!allTokens) {
      log(s, `${t.name} does not have all four tokens.`, 'fear', s.ctx.targetPlayer);
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    t.statuses.denyOpenNextTurn = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${t.name} cannot Open next turn.`, 'fear');
  }

  if (card.id === 'F4') { // Forced Mistake
    if (s.ctx.targetPlayer === undefined) { s.phase = 'awaiting_target_player'; return s; }
    const t = s.players[s.ctx.targetPlayer];
    if (!s.pendingReveal) {
      if (!t.hand.length) {
        log(s, `${t.name} holds no Thoughts.`, 'fear', s.ctx.targetPlayer);
        payCardAndDiscard(s);
        return finishCardAndEndTurn(s, null);
      }
      // Reveal up to 2 random cards
      const idxs = shuffle(t.hand.map((_, i) => i)).slice(0, Math.min(2, t.hand.length));
      const revealed = idxs.map(i => t.hand[i]);
      s.pendingReveal = { kind: 'forced_mistake', revealed, victim: s.ctx.targetPlayer };
      s.phase = 'awaiting_revealed_pick';
      return s;
    }
    if (s.ctx.revealedPick) {
      const victim = s.players[s.pendingReveal.victim];
      const idx = victim.hand.indexOf(s.ctx.revealedPick);
      if (idx !== -1) {
        victim.hand.splice(idx, 1);
        s.discard.unshift(s.ctx.revealedPick);
        log(s, `Forced Mistake: ${victim.name} loses ${CARDS_BY_ID[s.ctx.revealedPick].name}.`, 'fear', s.pendingReveal.victim);
      }
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    return s;
  }

  if (card.id === 'F5') { // Trap Shift
    const trapsInMood = s.traps.filter(t => cell(t.cellId).sector === cell(me.pos).sector);
    if (!trapsInMood.length) {
      log(s, `No traps in this Mood.`, 'fear');
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    if (!s.ctx.trapCell) {
      s.ctx.targetMode = 'trap_pick';
      s.phase = 'awaiting_target_trap';
      return s;
    }
    if (!s.ctx.targetCell) {
      s.ctx.targetMode = 'trap_dest';
      s.phase = 'awaiting_target_cell';
      return s;
    }
    const trap = s.traps.find(t => t.cellId === s.ctx.trapCell);
    if (trap && cell(s.ctx.targetCell).sector === cell(s.ctx.trapCell).sector
      && !s.traps.some(t => t.cellId === s.ctx.targetCell)
      && !isCellOccupied(s, s.ctx.targetCell)) {
      trap.cellId = s.ctx.targetCell;
      log(s, `Trap Shift: a trap moves.`, 'fear');
    }
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, null);
  }

  if (card.id === 'F6') { // Fear Chain
    me.statuses.fearChainArmed = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `Fear Chain laid.`, 'fear');
  }

  // ── MEMORY ────────────────────────────────────────────
  if (card.id === 'M1') { // Recall
    const eligible = s.discard.filter(id => ['logic', 'memory'].includes(CARDS_BY_ID[id].mood));
    if (!eligible.length) {
      log(s, `Recall: nothing safe to remember.`, 'memory');
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, null);
    }
    if (!s.ctx.discardPick) {
      s.phase = 'awaiting_discard_pick';
      return s;
    }
    const idx = s.discard.indexOf(s.ctx.discardPick);
    if (idx === -1) return s;
    s.discard.splice(idx, 1);
    me.hand.push(s.ctx.discardPick);
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} Recalls ${CARDS_BY_ID[s.ctx.discardPick].name}.`, 'memory');
  }

  if (card.id === 'M2') { // Refuse Control
    me.statuses.shieldChangeMood = true;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} Refuses Control.`, 'memory');
  }

  if (card.id === 'M3') { // Old Knowledge
    const count = Object.values(me.tokens).filter(Boolean).length;
    const gain = Math.min(3, count);
    me.knowledge += gain;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `Old Knowledge: ${me.name} +${gain} K.`, 'memory');
  }

  if (card.id === 'M4') { // Second Thought — draw and end
    drawCard(s, s.currentPlayer);
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} folds into a Second Thought.`, 'memory');
  }

  if (card.id === 'M5') { // Memory Shield
    me.statuses.shieldTrap = true;
    // Spec: "lasts until the start of your next turn." advanceTurn clears
    // it when s.turn >= expiryTurn for that player. Set to current turn + 1
    // so it survives advanceTurn for opponents but expires when this player
    // returns and starts their next turn.
    me.statuses.shieldTrapExpiryTurn = s.turn + 1;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} sets a Memory Shield (until next turn).`, 'memory');
  }

  if (card.id === 'M6') { // Calm Mind
    if (me.statuses.trapped) {
      me.statuses.trapped = false;
      payCardAndDiscard(s);
      return finishCardAndEndTurn(s, `${me.name} breaks the Snare.`, 'memory');
    }
    me.knowledge += 1;
    payCardAndDiscard(s);
    return finishCardAndEndTurn(s, `${me.name} steadies. +1 K.`, 'memory');
  }

  return s;
}

const __G_ENGINE = typeof window !== 'undefined' ? window : globalThis;
Object.assign(__G_ENGINE, {
  initialGame, reducer, ORDER, PLAYER_COLORS, WIN_KNOWLEDGE,
  cell, cellsInSector, isCellOccupied, emptyAdjacent,
  mirrorCellInSector, sameLevelCellsInSector, rotateCell,
  forceChangeMood, drawCard, discardCard, maybeTriggerTrap,
  checkTokenGain, log, advanceTurn, clone,
  applyOrPrompt, payCardAndDiscard, finishCardAndEndTurn,
});

export {
  initialGame, reducer, ORDER, PLAYER_COLORS, WIN_KNOWLEDGE,
  cell, cellsInSector, isCellOccupied, emptyAdjacent,
  mirrorCellInSector, sameLevelCellsInSector, rotateCell,
  forceChangeMood, drawCard, discardCard, maybeTriggerTrap,
  checkTokenGain, log, advanceTurn, clone,
  applyOrPrompt, payCardAndDiscard, finishCardAndEndTurn,
};

