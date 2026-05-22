// room.jsx — Firebase Realtime DB rooms for MindTrap.
//
// Loads after the Firebase SDK in Play.html. Expects `window.FIREBASE_CONFIG`
// to be set there. If absent, useRoom() returns a clearly-flagged offline
// stub so the page still renders the lobby UI (with a config-needed banner).

const FB = {
  app: null,
  db: null,
  initialized: false,
  configError: null,
};

function initFirebase() {
  if (FB.initialized) return FB;
  try {
    if (typeof firebase === 'undefined') {
      FB.configError = 'Firebase SDK not loaded — check the <script> tags in Play.html.';
      return FB;
    }
    if (window.__firebaseConfigMissing) {
      FB.configError = 'firebase-config.js not found. Copy .env.example to .env, fill it in, then run `node scripts/build-firebase-config.mjs`.';
      return FB;
    }
    if (!window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.databaseURL) {
      FB.configError = 'window.FIREBASE_CONFIG missing or has no databaseURL — check that firebase-config.js sets it correctly.';
      return FB;
    }
    if (String(window.FIREBASE_CONFIG.databaseURL).includes('REPLACE_ME')) {
      FB.configError = 'firebase-config.js still has REPLACE_ME placeholders — fill in .env and re-run the generator.';
      return FB;
    }
    FB.app = firebase.initializeApp(window.FIREBASE_CONFIG);
    FB.db = firebase.database();
    FB.initialized = true;
  } catch (e) {
    FB.configError = `Firebase init failed: ${e.message}`;
  }
  return FB;
}

// Stable per-browser identity (no Firebase auth — friendly play, no secrets).
function getOrCreateUid() {
  try {
    let uid = localStorage.getItem('mindtrap_uid');
    if (!uid) {
      uid = (crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      localStorage.setItem('mindtrap_uid', uid);
    }
    return uid;
  } catch (e) {
    // localStorage blocked (private mode); fall back to in-memory id
    if (!window.__mindtrap_runtime_uid) {
      window.__mindtrap_runtime_uid = crypto.randomUUID();
    }
    return window.__mindtrap_runtime_uid;
  }
}

// 6-char A-Z0-9 (avoids 0/O/I/1 confusion).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function genCode() {
  let out = '';
  for (let i = 0; i < 6; i++) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}

// Pluck the ?room= param from the URL.
function getRoomCodeFromUrl() {
  const p = new URLSearchParams(window.location.search);
  const c = p.get('room');
  return c ? c.toUpperCase() : null;
}
function setRoomCodeInUrl(code) {
  const url = new URL(window.location.href);
  if (code) url.searchParams.set('room', code);
  else url.searchParams.delete('room');
  window.history.replaceState({}, '', url.toString());
}

// ── Async room operations ────────────────────────────────────
async function createRoom({ numPlayers, hostName }) {
  const fb = initFirebase();
  if (!fb.initialized) throw new Error(fb.configError || 'Firebase not initialized');
  const uid = getOrCreateUid();
  // Retry to avoid collisions. 32^6 codes; collisions extremely rare.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = genCode();
    const ref = fb.db.ref(`rooms/${code}`);
    const snap = await ref.get();
    if (snap.exists()) continue;
    const room = {
      code,
      host: uid,
      numPlayers,
      status: 'lobby',
      players: { [uid]: { uid, name: hostName, slot: 0, joinedAt: Date.now() } },
      createdAt: Date.now(),
    };
    await ref.set(room);
    // Best-effort: if the host's tab closes, mark the room abandoned.
    ref.child('status').onDisconnect().set('abandoned');
    return code;
  }
  throw new Error('Could not allocate a unique room code; try again.');
}

async function joinRoom({ code, name }) {
  const fb = initFirebase();
  if (!fb.initialized) throw new Error(fb.configError || 'Firebase not initialized');
  const uid = getOrCreateUid();
  const ref = fb.db.ref(`rooms/${code}`);
  const snap = await ref.get();
  if (!snap.exists()) throw new Error(`No room with code ${code}.`);
  const room = snap.val();
  if (room.status === 'abandoned') throw new Error('That room was abandoned.');
  // Already in the room? Just update the name.
  if (room.players && room.players[uid]) {
    await ref.child(`players/${uid}/name`).set(name);
    return room;
  }
  const taken = room.players ? Object.values(room.players).length : 0;
  if (taken >= room.numPlayers) throw new Error('Room is full.');
  if (room.status !== 'lobby') throw new Error('Game already in progress.');
  // Find next free slot (slots are 0..numPlayers-1; assigned by joinedAt order).
  const usedSlots = new Set(Object.values(room.players || {}).map(p => p.slot));
  let slot = 0;
  while (usedSlots.has(slot)) slot += 1;
  await ref.child(`players/${uid}`).set({ uid, name, slot, joinedAt: Date.now() });
  return ref.get().then(s => s.val());
}

async function startGameAsHost(code) {
  const fb = initFirebase();
  const ref = fb.db.ref(`rooms/${code}`);
  const snap = await ref.get();
  const room = snap.val();
  if (!room) throw new Error('Room is gone.');
  const uid = getOrCreateUid();
  if (room.host !== uid) throw new Error('Only the host can start.');
  const playersBySlot = Object.values(room.players || {}).sort((a, b) => a.slot - b.slot);
  if (playersBySlot.length < room.numPlayers) throw new Error('Waiting for all players to join.');
  // Build the initial reducer state from the canonical engine.
  const names = playersBySlot.map(p => p.name);
  const state = initialGame(room.numPlayers, names);
  // Attach uids onto the state's player records so action validation can map
  // "who sent this" → which slot.
  for (let i = 0; i < state.players.length; i++) state.players[i].uid = playersBySlot[i].uid;
  await ref.update({ state, status: 'playing', startedAt: Date.now() });
}

async function leaveRoom(code) {
  const fb = initFirebase();
  if (!fb.initialized) return;
  const uid = getOrCreateUid();
  await fb.db.ref(`rooms/${code}/players/${uid}`).remove();
}

// ── React hook: subscribe to a room + dispatch ──────────────
function useRoom(code) {
  const [room, setRoom] = React.useState(null);
  const [err, setErr] = React.useState(null);
  const myUid = getOrCreateUid();

  React.useEffect(() => {
    if (!code) return undefined;
    const fb = initFirebase();
    if (!fb.initialized) { setErr(fb.configError); return undefined; }
    const ref = fb.db.ref(`rooms/${code}`);
    const cb = ref.on('value', (snap) => setRoom(snap.val()), (e) => setErr(e.message));
    return () => ref.off('value', cb);
  }, [code]);

  // Host loop — consume the actions queue and write back new state.
  const isHost = room && room.host === myUid;
  React.useEffect(() => {
    if (!isHost || !room || room.status !== 'playing') return undefined;
    const fb = initFirebase();
    if (!fb.initialized) return undefined;
    const aRef = fb.db.ref(`rooms/${code}/actions`);
    const onChild = aRef.on('child_added', async (snap) => {
      const { from, action } = snap.val() || {};
      const key = snap.key;
      try {
        // Re-fetch latest state inside a transaction-ish flow.
        const stateSnap = await fb.db.ref(`rooms/${code}/state`).get();
        let curState = stateSnap.val();
        if (!curState) { await snap.ref.remove(); return; }
        // Defensive: ignore actions from a player whose turn it isn't,
        // EXCEPT for "always allowed" actions that don't depend on turn.
        const allowAny = ['DISMISS_PASS'];
        const senderSlot = curState.players.findIndex(p => p.uid === from);
        const isSendersTurn = senderSlot === curState.currentPlayer;
        if (!allowAny.includes(action.type) && !isSendersTurn) {
          await snap.ref.remove();
          return;
        }
        const nextState = reducer(curState, action);
        await fb.db.ref(`rooms/${code}/state`).set(nextState);
        if (nextState.phase === 'won') {
          await fb.db.ref(`rooms/${code}/status`).set('finished');
        }
      } finally {
        await fb.db.ref(`rooms/${code}/actions/${key}`).remove();
      }
    });
    return () => aRef.off('child_added', onChild);
  }, [isHost, code, room?.status]);

  const dispatch = React.useCallback((action) => {
    const fb = initFirebase();
    if (!fb.initialized) return;
    fb.db.ref(`rooms/${code}/actions`).push({ from: myUid, action, ts: Date.now() });
  }, [code, myUid]);

  return { room, err, myUid, isHost, dispatch };
}

Object.assign(window, {
  initFirebase, getOrCreateUid, genCode,
  getRoomCodeFromUrl, setRoomCodeInUrl,
  createRoom, joinRoom, startGameAsHost, leaveRoom,
  useRoom,
});
