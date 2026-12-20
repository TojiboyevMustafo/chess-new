// Chess online server — zero dependencies (Node 18+).  Run:  node server/server.js
// Players, friends, live games (server-validated moves, 30s clock), Elo ratings and rewards.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { start, legal } from "../src/engine.js";
import { playMove, passTurnS, MOVE_TIME, other } from "../src/rules.js";
import { ID_RE, normId } from "../src/ids.js";

const PORT = process.env.PORT || 8787;
const FILE = process.env.DATA_FILE || path.join(path.dirname(fileURLToPath(import.meta.url)), "data.json");
const WIN_POINTS = 30, DRAW_POINTS = 10, K = 32, MAX_MISSES = 3;

/* ---------- data ---------- */
const users = new Map(); // id -> {id,secret,name,avatar,photo,rating,points,friends:[...]}
try { for (const u of Object.values(JSON.parse(fs.readFileSync(FILE, "utf8")))) users.set(u.id, { pending: [], ...u }); } catch { /* first run */ }
let saveT = null;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => fs.writeFile(FILE, JSON.stringify(Object.fromEntries(users)), () => {}), 800); };

const conns = new Map();     // id -> Set<res>   (open event streams)
const games = new Map();     // gid -> game
const inGame = new Map();    // userId -> gid
const challenges = new Map(); // "from>to" -> {from,to,timer}

const online = (id) => (conns.get(id)?.size || 0) > 0;
const pub = (u) => ({ id: u.id, name: u.name, avatar: u.avatar, photo: u.photo, rating: u.rating, online: online(u.id), busy: inGame.has(u.id) });
const friendList = (u) => u.friends.map((id) => users.get(id)).filter(Boolean).map(pub);
const send = (id, event, data) => { for (const res of conns.get(id) || []) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
const pushFriends = (u) => send(u.id, "friends", friendList(u));
const presence = (u) => u.friends.forEach((f) => users.has(f) && pushFriends(users.get(f)));

/* ---------- helpers ---------- */
const clean = (b, u = {}) => {
  const o = { name: String(b.name ?? u.name ?? "Player").trim().slice(0, 16) || "Player", avatar: String(b.avatar ?? u.avatar ?? "f1").slice(0, 12) };
  o.photo = typeof b.photo === "string" && b.photo.startsWith("data:image/") && b.photo.length < 40000 ? b.photo : (b.photo === null ? null : u.photo ?? null);
  const r = Number(b.rating ?? u.rating ?? 800), p = Number(b.points ?? u.points ?? 0);
  o.rating = Math.max(100, Math.min(3500, Math.round(Number.isFinite(r) ? r : 800)));
  o.points = Math.max(0, Math.min(1e7, Math.round(Number.isFinite(p) ? p : 0)));
  return o;
};
const elo = (r, opp, score) => Math.round(K * (score - 1 / (1 + 10 ** ((opp - r) / 400))));
const fail = (res, code, msg) => { res.writeHead(code, HEAD); res.end(JSON.stringify({ error: msg })); };
const ok = (res, data = {}) => { res.writeHead(200, HEAD); res.end(JSON.stringify(data)); };
const HEAD = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "GET,POST,OPTIONS" };

/* ---------- games ---------- */
const stateOf = (g) => ({
  id: g.id, w: pub(users.get(g.w)), b: pub(users.get(g.b)), S: g.S, last: g.last, rook: g.rook, caps: g.caps, fx: g.fx, fxn: g.fxn,
  seq: g.seq, over: g.over, draw: g.drawBy, left: Math.max(0, g.deadline - Date.now()), notice: g.notice,
});
const push = (g) => { const s = stateOf(g); send(g.w, "game", s); send(g.b, "game", s); };

function arm(g) {
  clearTimeout(g.timer);
  g.deadline = Date.now() + MOVE_TIME * 1000;
  g.timer = setTimeout(() => timeout(g), MOVE_TIME * 1000 + 200);
}

function finish(g, end) {
  clearTimeout(g.timer); g.over = end; g.seq++;
  const W = users.get(g.w), B = users.get(g.b), sw = end.result === "w" ? 1 : end.result === "b" ? 0 : 0.5;
  const dw = elo(W.rating, B.rating, sw), db = elo(B.rating, W.rating, 1 - sw);
  const res = { w: sw === 1 ? "win" : sw === 0 ? "loss" : "draw", b: sw === 0 ? "win" : sw === 1 ? "loss" : "draw" };
  for (const [c, u, dr] of [["w", W, dw], ["b", B, db]]) {
    const dp = res[c] === "win" ? WIN_POINTS : res[c] === "draw" ? DRAW_POINTS : 0;
    u.rating = Math.max(100, u.rating + dr); u.points += dp;
    const rw = { gid: g.id, result: res[c], dr, dp };
    u.pending.push(rw); send(u.id, "reward", rw);
    inGame.delete(u.id);
  }
  push(g); save(); presence(W); presence(B);
  setTimeout(() => games.delete(g.id), 10 * 60 * 1000);
}

function timeout(g) {
  if (g.over) return;
  const t = g.S.t;
  if (++g.misses[t] >= MAX_MISSES) return finish(g, { result: other(t), reason: "abandon" });
  const r = passTurnS(g.S);
  if (r.end) return finish(g, r.end);
  g.S = r.S; g.seq++; g.fx = null; g.rook = null; g.notice = "Time's up — turn passed";
  arm(g); push(g);
}

function newGame(a, b) {
  const flip = Math.random() < 0.5, [w, bl] = flip ? [b, a] : [a, b];
  const g = { id: Math.random().toString(36).slice(2, 10), w, b: bl, S: start(), last: null, rook: null, caps: { w: [], b: [] }, hm: 0,
    seq: 0, fx: null, fxn: 0, over: null, drawBy: null, misses: { w: 0, b: 0 }, notice: "", timer: null, deadline: 0 };
  games.set(g.id, g); inGame.set(w, g.id); inGame.set(bl, g.id);
  arm(g); push(g); presence(users.get(w)); presence(users.get(bl));
  return g;
}

/* ---------- routes ---------- */
const routes = {
  "/register": (b, res) => {
    const id = String(b.id || "").toUpperCase();
    if (!ID_RE.test(id) || typeof b.secret !== "string" || b.secret.length < 16) return fail(res, 400, "Bad ID");
    let u = users.get(id);
    if (u && u.secret !== b.secret) return fail(res, 409, "ID taken");
    if (!u) { u = { id, secret: b.secret, friends: [], pending: [], ...clean(b) }; users.set(id, u); }
    else Object.assign(u, clean(b, u));
    save(); ok(res, { ok: true });
  },
  "/profile": (b, res, u) => { Object.assign(u, clean(b, u)); save(); presence(u); ok(res); },
  "/player/lookup": (b, res, u) => { // search a player by ID (shows their card before adding)
    const id = normId(b.playerId);
    if (!ID_RE.test(id)) return fail(res, 400, "IDs look like AB12345 — 2 letters and 5 digits");
    const f = users.get(id);
    if (!f) return fail(res, 404, "No player with this ID");
    ok(res, { player: pub(f), friend: u.friends.includes(id), self: id === u.id });
  },
  "/friends/add": (b, res, u) => {
    const fid = normId(b.friendId), f = users.get(fid);
    if (fid === u.id) return fail(res, 400, "That's your own ID");
    if (!f) return fail(res, 404, "No player with that ID");
    if (u.friends.includes(fid)) return fail(res, 400, `${f.name} is already your friend`);
    u.friends.push(fid); f.friends.push(u.id); save();
    pushFriends(u); pushFriends(f); send(f.id, "toast", { text: `${u.name} added you as a friend` });
    ok(res, { friend: pub(f) });
  },
  "/friends/remove": (b, res, u) => {
    const fid = normId(b.friendId), f = users.get(fid);
    u.friends = u.friends.filter((x) => x !== fid); if (f) f.friends = f.friends.filter((x) => x !== u.id);
    save(); pushFriends(u); f && pushFriends(f); ok(res);
  },
  "/challenge": (b, res, u) => {
    const to = normId(b.to), f = users.get(to);
    if (!f || !u.friends.includes(to)) return fail(res, 400, "Add them as a friend first");
    if (!online(to)) return fail(res, 400, `${f.name} is offline`);
    if (inGame.has(to)) return fail(res, 400, `${f.name} is in a game`);
    if (inGame.has(u.id)) return fail(res, 400, "You are already in a game");
    const key = `${u.id}>${to}`; clearTimeout(challenges.get(key)?.timer);
    challenges.set(key, { from: u.id, to, timer: setTimeout(() => { challenges.delete(key); send(to, "challenge-cancel", {}); send(u.id, "declined", { name: f.name, text: "didn't answer" }); }, 60000) });
    send(to, "challenge", { from: pub(u) }); ok(res);
  },
  "/challenge/respond": (b, res, u) => {
    const from = normId(b.from), key = `${from}>${u.id}`, c = challenges.get(key), f = users.get(from);
    if (!c || !f) return fail(res, 400, "That challenge has expired");
    clearTimeout(c.timer); challenges.delete(key);
    if (!b.accept) { send(from, "declined", { name: u.name, text: "declined" }); return ok(res); }
    if (inGame.has(from) || inGame.has(u.id)) return fail(res, 400, "Someone is already in a game");
    ok(res, { game: stateOf(newGame(from, u.id)) });
  },
  "/game/move": (b, res, u) => {
    const g = games.get(b.gid);
    if (!g || g.over) return fail(res, 400, "Game is over");
    const col = g.w === u.id ? "w" : g.b === u.id ? "b" : null;
    if (!col) return fail(res, 403, "Not your game");
    if (g.S.t !== col) return fail(res, 400, "Not your turn");
    const m = legal(g.S).find((x) => x.f === b.from && x.t === b.to && (x.pr || null) === (b.pr || null));
    if (!m) return fail(res, 400, "Illegal move");
    const r = playMove(g.S, m, g.hm);
    if (r.cap) { g.caps[col].push(r.cap); g.fxn++; g.fx = { id: g.fxn, sq: r.capSq, piece: r.cap, by: col }; } else g.fx = null;
    g.S = r.S; g.hm = r.hm; g.last = [m.f, m.t]; g.rook = r.rook; g.seq++; g.notice = ""; g.misses[col] = 0; g.drawBy = null;
    if (r.end) finish(g, r.end); else { arm(g); push(g); }
    ok(res, { game: stateOf(g) });
  },
  "/game/resign": (b, res, u) => {
    const g = games.get(b.gid);
    if (g && !g.over && (g.w === u.id || g.b === u.id)) finish(g, { result: g.w === u.id ? "b" : "w", reason: "resign" });
    ok(res);
  },
  "/game/draw": (b, res, u) => { // offer a draw / accept an offer / decline an offer
    const g = games.get(b.gid);
    if (!g || g.over) return fail(res, 400, "Game is over");
    const col = g.w === u.id ? "w" : g.b === u.id ? "b" : null;
    if (!col) return fail(res, 403, "Not your game");
    if (b.accept === false) { // decline
      if (g.drawBy && g.drawBy !== col) { send(g[g.drawBy], "toast", { text: `${u.name} declined your draw offer` }); g.drawBy = null; push(g); }
      return ok(res);
    }
    if (g.drawBy && g.drawBy !== col) { finish(g, { result: "d", reason: "agreed" }); return ok(res, { game: stateOf(g) }); }
    g.drawBy = col; push(g); ok(res);
  },
  "/game/sync": (b, res) => { const g = games.get(b.gid); ok(res, { game: g ? stateOf(g) : null }); },
  "/ack": (b, res, u) => { u.pending = u.pending.filter((r) => r.gid !== b.gid); save(); ok(res); },
};

function events(req, res, url) {
  const u = users.get(String(url.searchParams.get("id") || "").toUpperCase());
  if (!u || u.secret !== url.searchParams.get("secret")) { res.writeHead(401, HEAD); return res.end(); }
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive", "Access-Control-Allow-Origin": "*", "X-Accel-Buffering": "no" });
  if (!conns.has(u.id)) conns.set(u.id, new Set());
  conns.get(u.id).add(res);
  const g = games.get(inGame.get(u.id)) || null;
  const incoming = [...challenges.values()].filter((c) => c.to === u.id).map((c) => ({ from: pub(users.get(c.from)) }));
  send(u.id, "hello", { friends: friendList(u), game: g && stateOf(g), rewards: u.pending, challenges: incoming });
  presence(u);
  req.on("close", () => { conns.get(u.id)?.delete(res); if (!online(u.id)) presence(u); });
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") { res.writeHead(204, HEAD); return res.end(); }
  if (req.method === "GET" && url.pathname === "/api/events") return events(req, res, url);
  if (req.method === "GET" && url.pathname === "/api/health") return ok(res, { ok: true, players: users.size, games: games.size });
  const name = url.pathname.replace(/^\/api/, "");
  if (req.method !== "POST" || !routes[name]) return fail(res, 404, "Not found");
  let raw = "";
  req.on("data", (c) => { raw += c; if (raw.length > 300000) req.destroy(); });
  req.on("end", () => {
    let b; try { b = raw ? JSON.parse(raw) : {}; } catch { return fail(res, 400, "Bad JSON"); }
    try {
      if (name === "/register") return routes[name](b, res);
      const u = users.get(String(b.id || "").toUpperCase());
      if (!u || u.secret !== b.secret) return fail(res, 401, "Unknown player");
      routes[name](b, res, u);
    } catch (e) { console.error(e); fail(res, 500, "Server error"); }
  });
}).listen(PORT, () => console.log(`Chess server listening on :${PORT}`));

setInterval(() => { for (const set of conns.values()) for (const r of set) r.write(": ping\n\n"); }, 20000);
