# Chess (React + Vite)

Play against the bot (4 levels), pass-and-play on one device, or **online with friends**.

```bash
npm install
npm run dev          # the game  → http://localhost:5173
npm run server       # the online server → http://localhost:8787 (needed for friends / online games)
npm run build        # production build → dist/
```

## What's inside
* **Profile & ID** – on first launch you pick a name and avatar. Every player gets a unique **player ID** in the form `AB12345` (2 letters + 5 digits). Type a friend's ID on the Friends screen and their card appears so you can add them.
* **Avatars** – use your own photo (＋), pick one of **12 free gift avatars** (6 animals + 6 people), or unlock **11 premium avatars with points** (100 → 1000: chess-piece badges, astronaut, wizard, prince, princess…).
* **Points** – 50 welcome points. Beat the bot: EASY +10, MEDIUM +20, HARD +35, PROFESSIONAL +60 (draw = ⅓). Win an online game: +30 (draw +10). Prices/rewards: `src/avatars.jsx`, `src/store.js`, `server/server.js`.
* **Rating** – Elo, starts at 800, shown on every player plate. Bots are rated 600 / 1000 / 1500 / 1900.
* **Friends & online play** – add a friend by ID, see who's online, press **Play** to challenge them. The server validates every move and runs the 30‑second clock.
* **30 seconds per move** in every mode. If time runs out the turn passes (if you're in check you lose on time; 3 timeouts in a row in an online game = abandoned).
* **Move pieces** by tapping, or **drag & drop** – with the mouse on desktop, with your finger on phones (the piece floats above your finger).
* **Draw & Resign** buttons under the board. Pass & Play: both players confirm a draw. Vs bot: the bot accepts a draw only if it isn't clearly better (and not before move 6). Online: you offer, your opponent accepts or declines. Resign = you lose.
* **Castling** – tap the king, then tap either the highlighted rook or the two‑square target.
* Installable PWA (**Install Chess** button on the menu; needs HTTPS).

## Online server
`server/server.js` has **no dependencies** (Node 18+). It stores players in `server/data.json` (set `DATA_FILE` to put it on a persistent disk) and uses Server‑Sent Events for live updates.

1. Deploy the repo somewhere that runs Node over HTTPS (Render, Railway, Fly.io, a VPS…), start command: `node server/server.js` (reads `PORT`).
2. Build the app with the server's address:  
   `VITE_SERVER_URL=https://your-server.example.com npm run build`
3. Upload `dist/` to any static host (Netlify, Vercel, GitHub Pages…).

Without `VITE_SERVER_URL` the game still works fully offline (bots + pass & play); the online button just says it isn't available.

**If a friend's ID doesn't show up:** the app and the server must be the same version. After updating the app, redeploy `server/server.js` too — an old server refuses the new `AB12345` IDs and doesn't know the ID lookup. The Friends screen now says so ("server is out of date"), and has a **Retry** button.

**Good to know:** this is a casual‑game design — profile points/rating are stored on the player's device and synced to the server, so a determined player could edit their own points. Online game results (moves, clocks, rating changes) are decided by the server.
