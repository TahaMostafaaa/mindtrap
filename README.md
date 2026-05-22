# MindTrap

A wheel-based party/thought game. Single-player game lives in `MindTrap.html`;
online multiplayer rooms live in `Play.html`.

The codebase has no build step — open the HTML files in a browser (served by
any static file server) and they work directly. JSX is compiled in-browser
via Babel; pure-JS rule files load as ES modules.

## Run locally

Serve the project directory with any static server, for example:

```
python3 -m http.server 8000
# then open http://localhost:8000/MindTrap.html
# or       http://localhost:8000/Play.html
```

## Configure Firebase (required for `Play.html` multiplayer)

Online rooms use Firebase Realtime Database. Until a config is in place,
the lobby shows a "Firebase not configured" banner.

1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Realtime Database** (Build → Realtime Database → Create Database)
3. Register a **Web app** under Project Settings → Your apps → `</>`
4. Copy the values from the SDK snippet into a local `.env`:

   ```
   cp .env.example .env
   # fill in the FIREBASE_* values
   node scripts/build-firebase-config.mjs
   ```

   This generates `firebase-config.js`, which `Play.html` loads.

   Alternatively, copy `firebase-config.example.js` to `firebase-config.js`
   and paste your values in directly.

Both `.env` and `firebase-config.js` are gitignored.

### Realtime Database rules (friendly play)

```json
{ "rules": { ".read": true, ".write": true } }
```

These are intentionally open and should be tightened before opening the game
to a public audience.

## Tests

```
node tests/harness.mjs
```
