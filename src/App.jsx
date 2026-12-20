import { useState, useEffect, useRef } from "react";
import { W, start, legal, inCheck, best, ev } from "./engine";
import { playMove, passTurnS, MOVE_TIME, other, REASON } from "./rules";
import { PIECES } from "./pieces";
import { Icon, Coin } from "./Icons";
import { Avatar } from "./avatars";
import { BOT_RATING, BOT_REWARD, loadProfile, saveProfile, elo, sign, genId, genSecret } from "./store";
import * as Net from "./api";
import { Onboarding, ProfileScreen } from "./Profile";
import { FriendsScreen } from "./Friends";
import { inTelegram } from "./telegram";

const DIFF = [
  { label: "EASY", p: "p", desc: "Just for fun" },
  { label: "MEDIUM", p: "n", desc: "A fair fight" },
  { label: "HARD", p: "r", desc: "Bring your A-game" },
  { label: "PROFESSIONAL", p: "q", desc: "Grandmaster mood" },
];
// Piece animation speed (seconds). Raise these for slower, calmer moves; lower them for snappier ones.
const MOVE_BASE = 0.45, MOVE_PER_SQUARE = 0.075, MOVE_MAX = 0.95;
const moveDur = (squares) => Math.min(MOVE_MAX, MOVE_BASE + MOVE_PER_SQUARE * squares);
// Captures are snappier than quiet moves: the attacker strikes fast and the impact lands sooner.
const CAPTURE_BASE = 0.26, CAPTURE_PER_SQUARE = 0.035, CAPTURE_MAX = 0.5;
const captureDur = (squares) => Math.min(CAPTURE_MAX, CAPTURE_BASE + CAPTURE_PER_SQUARE * squares);
const BASE = import.meta.env.BASE_URL;
const NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const titleCase = (s) => s[0] + s.slice(1).toLowerCase();

/* ---------- game logic (UI side) ---------- */
function overInfo(g, end) {
  const { result, reason } = end, why = REASON[reason] || "";
  if (result === "d") return { kind: "draw", text: reason === "draw" ? "Draw." : reason === "agreed" ? "Draw by agreement." : `Draw — ${why.toLowerCase()}.` };
  const won = g.me === result;
  if (reason === "resign") {
    if (g.mode === "bot") return won ? { kind: "win", text: "The bot resigned." } : { kind: "lose", text: "You resigned." };
    if (g.online) return won ? { kind: "win", text: `You win! ${g.players[other(result)].name} resigned.` } : { kind: "lose", text: "You resigned." };
    return { kind: "win", text: `${result === "w" ? "Black" : "White"} resigned. ${result === "w" ? "White" : "Black"} wins!` };
  }
  if (g.mode === "bot") return { kind: won ? "win" : "lose", text: `${won ? "You win!" : "Bot wins!"} ${why}.` };
  if (g.online) return { kind: won ? "win" : "lose", text: `${won ? "You win!" : `${g.players[result].name} wins!`} ${why}.` };
  return { kind: "win", text: `${result === "w" ? "White" : "Black"} wins! ${why}.` };
}

function newGame(mode, diff, me) {
  const S = start();
  return { gid: uid(), S, L: legal(S), mode, diff, me, online: false, sel: null, mv: [], last: null, caps: { w: [], b: [] }, hm: 0, over: null,
    paused: false, confirm: false, ask: null, draw: null, noAnim: false, promo: null, chk: false, fresh: true, notice: "", time: MOVE_TIME, fx: null, fxn: 0, rook: null, seq: 0 };
}

function applyMove(g, m, noAnim = false) {
  const S = g.S, r = playMove(S, m, g.hm);
  const caps = { ...g.caps };
  if (r.cap) caps[S.t] = [...caps[S.t], r.cap];
  const ng = { ...g, S: r.S, L: r.L, chk: r.chk, caps, hm: r.hm, last: [m.f, m.t], sel: null, mv: [], promo: null, ask: null, draw: null, noAnim, fresh: false, notice: "",
    time: MOVE_TIME, fx: r.cap ? { id: g.fxn + 1, sq: r.capSq, piece: r.cap, by: S.t } : null, fxn: r.cap ? g.fxn + 1 : g.fxn, rook: r.rook, seq: g.seq + 1 };
  ng.over = r.end ? overInfo(ng, r.end) : null;
  return ng;
}

// 30 seconds ran out: the turn passes to the opponent (if the player is in check, they lose on time).
function passTurn(g) {
  const r = passTurnS(g.S);
  if (r.end) return { ...g, sel: null, mv: [], promo: null, over: overInfo(g, r.end) };
  return { ...g, S: r.S, L: r.L, chk: r.chk, sel: null, mv: [], promo: null, ask: null, noAnim: false, time: MOVE_TIME, fresh: false, fx: null, rook: null,
    notice: "Time's up — turn passed", seq: g.seq + 1 };
}

// Online: turn the server's game state into our UI state.
function fromServer(sg, myId) {
  const g = { gid: sg.id, online: true, mode: "online", diff: 0, me: sg.w.id === myId ? "w" : "b", S: sg.S, L: legal(sg.S), chk: inCheck(sg.S),
    sel: null, mv: [], last: sg.last, rook: sg.rook, fx: sg.fx, fxn: sg.fxn, caps: sg.caps, paused: false, confirm: false, ask: null, draw: sg.draw, noAnim: false, promo: null,
    fresh: !sg.last, notice: sg.notice || "", seq: sg.seq, hm: 0, players: { w: sg.w, b: sg.b },
    deadline: Date.now() + sg.left, time: Math.ceil(sg.left / 1000) };
  g.over = sg.over ? overInfo(g, sg.over) : null;
  return g;
}

/* ---------- small components ---------- */
function PieceDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="gw" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#f3f3f0" /><stop offset="1" stopColor="#c8c8c4" />
        </linearGradient>
        <linearGradient id="gb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#737373" /><stop offset=".5" stopColor="#515151" /><stop offset="1" stopColor="#303030" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Piece({ p }) {
  const w = W(p);
  return (
    <svg className="pc" viewBox="0 0 100 100" aria-hidden="true"
      style={{ "--st": w ? "#2a2a2a" : "#1b1b1b", "--ln": w ? "#a8a8a8" : "#909090", "--eye": w ? "#2a2a2a" : "#e6e6e6" }}>
      <g fill={w ? "url(#gw)" : "url(#gb)"} stroke={w ? "#2a2a2a" : "#1b1b1b"} strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round"
        dangerouslySetInnerHTML={{ __html: PIECES[p.toLowerCase()] }} />
    </svg>
  );
}

function Modal({ title, sub, children, label }) {
  return (
    <div className="ov"><div className="card modal" role="dialog" aria-label={label || title}>
      <h3>{title}</h3>{sub && <p>{sub}</p>}{children}
    </div></div>
  );
}

const fmt = (t) => `0:${String(Math.max(t, 0)).padStart(2, "0")}`;
const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const Pills = ({ rating, points }) => (
  <span className="pills">
    <span className="pill"><Icon n="trophy" />{rating}</span>
    <span className="pill"><Coin size={16} />{points}</span>
  </span>
);
const castleRook = (m) => (m.t & ~7) + ((m.t & 7) === 6 ? 7 : 0); // rook square used by a castling move

/* ---------- app ---------- */
export default function App() {
  const [profile, setProfile] = useState(loadProfile);
  const [screen, setScreen] = useState("menu");
  const [g, setG] = useState(null);
  const [pend, setPend] = useState(null);
  const [dp, setDp] = useState(null);
  const [installed, setInstalled] = useState(standalone() || inTelegram); // no "Install" inside Telegram
  const [help, setHelp] = useState(false);
  const [netStatus, setNetStatus] = useState(Net.ONLINE_CONFIGURED ? "connecting" : "off");
  const [friends, setFriends] = useState([]);
  const [incoming, setIncoming] = useState(null);
  const [waiting, setWaiting] = useState(null);
  const [toast, setToast] = useState("");
  const profRef = useRef(profile); profRef.current = profile;
  const settled = useRef(new Set());
  const toastT = useRef();
  const gRef = useRef(null); gRef.current = g;
  const dragRef = useRef(null), ghostRef = useRef(null), noClick = useRef(0), commitRef = useRef(null);
  const [drag, setDrag] = useState(null); // piece being dragged: { piece, from, gs }

  const flash = (t) => { setToast(t); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(""), 3200); };
  const updateProfile = (patch) => setProfile((p) => { const n = typeof patch === "function" ? patch(p) : { ...p, ...patch }; saveProfile(n); return n; });

  /* install button */
  useEffect(() => {
    const a = (e) => { e.preventDefault(); setDp(e); };
    const b = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", a);
    window.addEventListener("appinstalled", b);
    return () => { window.removeEventListener("beforeinstallprompt", a); window.removeEventListener("appinstalled", b); };
  }, []);
  const install = async () => { if (dp) { dp.prompt(); await dp.userChoice.catch(() => {}); setDp(null); } else setHelp(true); };

  /* online: server events */
  const onServerGame = (sg, force) => setG((p) => {
    if (!sg) return p;
    const same = p && p.online && p.gid === sg.id;
    if (same && !force && sg.seq <= p.seq && !(sg.over && !p.over)) return { ...p, deadline: Date.now() + sg.left, players: { w: sg.w, b: sg.b }, draw: sg.draw };
    const n = fromServer(sg, profRef.current.id);
    if (same) { n.settled = p.settled; n.confirm = p.confirm; }
    return n;
  });
  const applyReward = (rw) => {
    updateProfile((p) => p.applied.includes(rw.gid) ? p : {
      ...p, rating: Math.max(100, p.rating + rw.dr), points: p.points + rw.dp, applied: [...p.applied.slice(-19), rw.gid],
      stats: { w: p.stats.w + (rw.result === "win"), l: p.stats.l + (rw.result === "loss"), d: p.stats.d + (rw.result === "draw") },
    });
    setG((p) => (p && p.gid === rw.gid ? { ...p, settled: { points: rw.dp, delta: rw.dr } } : p));
    Net.post("/ack", { gid: rw.gid }).catch(() => {});
  };
  useEffect(() => {
    if (!profile?.id) return;
    const off = Net.subscribe((t, d) => {
      switch (t) {
        case "status": setNetStatus(d); if (d === "conflict") updateProfile((p) => ({ ...p, id: genId(), secret: genSecret() })); break;
        case "hello": setFriends(d.friends); if (d.game && !d.game.over) onServerGame(d.game, true); d.rewards.forEach(applyReward); if (d.challenges[0]) setIncoming(d.challenges[0]); break;
        case "friends": setFriends(d); break;
        case "challenge": setIncoming(d); break;
        case "challenge-cancel": setIncoming(null); break;
        case "game": setWaiting(null); onServerGame(d); break;
        case "reward": applyReward(d); break;
        case "toast": flash(d.text); break;
        case "declined": setWaiting(null); flash(`${d.name} ${d.text}`); break;
        default:
      }
    });
    Net.connect(profile);
    return () => { off(); Net.disconnect(); };
  }, [profile?.id]); // eslint-disable-line
  useEffect(() => {
    if (netStatus !== "online" || !profile) return;
    const id = setTimeout(() => Net.syncProfile(profile), 700);
    return () => clearTimeout(id);
  }, [netStatus, profile?.name, profile?.avatar, profile?.photo, profile?.rating, profile?.points]); // eslint-disable-line

  /* clocks + bot */
  const isOnline = !!g?.online;
  const botTurn = !!g && g.mode === "bot" && g.S.t !== g.me && !g.over;
  const running = !!g && !g.over && !g.paused && !g.confirm && !botTurn;
  const S = g?.S;

  useEffect(() => { // local 30-second clock
    if (!running || isOnline) return;
    const id = setInterval(() => setG((p) => (p && !p.over ? { ...p, time: p.time - 1 } : p)), 1000);
    return () => clearInterval(id);
  }, [running, isOnline]);
  useEffect(() => { if (running && !isOnline && g.time <= 0) setG(passTurn); }, [running, isOnline, g?.time]); // eslint-disable-line
  useEffect(() => { // online clock follows the server's deadline
    if (!isOnline || g.over) return;
    const id = setInterval(() => setG((p) => (p && p.online && !p.over ? { ...p, time: Math.max(0, Math.ceil((p.deadline - Date.now()) / 1000)) } : p)), 300);
    return () => clearInterval(id);
  }, [isOnline, g?.over, g?.gid]); // eslint-disable-line

  useEffect(() => { // bot move
    if (!botTurn || g.paused || g.confirm) return;
    const diff = g.diff;
    const id = setTimeout(() => { const m = best(S, diff); setG((p) => (p && p.S === S ? applyMove(p, m) : p)); }, 650);
    return () => clearTimeout(id);
  }, [S, botTurn, g?.paused, g?.confirm]); // eslint-disable-line

  useEffect(() => { // rewards for bot games: points + rating
    if (!g || !g.over || g.mode !== "bot" || settled.current.has(g.gid)) return;
    settled.current.add(g.gid);
    const win = g.over.kind === "win", draw = g.over.kind === "draw";
    const pts = win ? BOT_REWARD[g.diff] : draw ? Math.round(BOT_REWARD[g.diff] / 3) : 0;
    const dr = elo(profRef.current.rating, BOT_RATING[g.diff], win ? 1 : draw ? 0.5 : 0, 20);
    updateProfile((p) => ({ ...p, rating: Math.max(100, p.rating + dr), points: p.points + pts,
      stats: { w: p.stats.w + (win ? 1 : 0), d: p.stats.d + (draw ? 1 : 0), l: p.stats.l + (!win && !draw ? 1 : 0) } }));
    setG((p) => (p && p.gid === g.gid ? { ...p, settled: { points: pts, delta: dr } } : p));
  }, [g?.over]); // eslint-disable-line

  useEffect(() => { // little haptic tap when a piece is captured
    if (g?.fx && navigator.vibrate) navigator.vibrate(g.me && g.me === other(g.fx.by) ? [35, 40, 35] : 22);
  }, [g?.fx?.id]); // eslint-disable-line
  useEffect(() => {
    if (!g?.notice) return;
    const id = setTimeout(() => setG((p) => (p ? { ...p, notice: "" } : p)), 2500);
    return () => clearTimeout(id);
  }, [g?.notice]);
  useEffect(() => { // Esc: pause / resume (not in online games — the clock can't stop)
    const k = (e) => {
      if (e.key !== "Escape") return;
      setG((p) => !p || p.online || p.over || p.promo ? p : p.paused ? { ...p, paused: false } : p.confirm ? { ...p, confirm: false } : { ...p, paused: true });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const upd = (patch) => setG((p) => ({ ...p, ...patch }));

  /* moves */
  const commit = (m, noAnim = false) => {
    if (g.online) {
      setG(applyMove(g, m, noAnim)); // optimistic: slide right away, server confirms
      Net.post("/game/move", { gid: g.gid, from: m.f, to: m.t, pr: m.pr }).catch(() =>
        Net.post("/game/sync", { gid: g.gid }).then((r) => r.game && onServerGame(r.game, true)).catch(() => {}));
    } else setG(applyMove(g, m, noAnim));
  };
  commitRef.current = commit;
  const doMove = (m) => (m.pr ? upd({ promo: g.L.filter((x) => x.f === m.f && x.t === m.t) }) : commit(m));

  const onSq = (s) => {
    if (Date.now() - noClick.current < 150) return; // click right after a drag-drop
    if (g.over || g.paused || g.confirm || g.ask || g.promo || botTurn) return;
    if (g.online && g.S.t !== g.me) return;
    const p = g.S.b[s], mine = p && W(p) === (g.S.t === "w");
    if (g.sel !== null && mine) { // castling: tap the king, then your rook (or rook, then king)
      const sp = g.S.b[g.sel];
      const cm = sp.toLowerCase() === "k" ? g.mv.find((m) => m.cs && castleRook(m) === s)
        : p.toLowerCase() === "k" ? g.L.find((m) => m.cs && m.f === s && castleRook(m) === g.sel) : null;
      if (cm) return doMove(cm);
    }
    if (mine) return upd({ sel: s, mv: g.L.filter((m) => m.f === s) });
    if (g.sel === null) return;
    const ms = g.mv.filter((m) => m.t === s);
    if (!ms.length) return upd({ sel: null, mv: [] });
    doMove(ms[0]);
  };

  /* drag & drop: mouse on desktop, finger on phones (tap-tap still works) */
  const canAct = () => {
    const x = gRef.current;
    if (!x || x.over || x.paused || x.confirm || x.ask || x.promo) return false;
    if (x.mode === "bot" && x.S.t !== x.me) return false;
    return !(x.online && x.S.t !== x.me);
  };
  const placeGhost = () => {
    const d = dragRef.current, el = ghostRef.current;
    if (d && el && d.started) el.style.transform = `translate(${d.px - d.gs / 2}px,${d.py + d.off - d.gs / 2}px)`;
  };
  const onDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const sqEl = e.target.closest(".sq");
    if (!sqEl || !canAct()) return;
    const s = +sqEl.dataset.s, p = g.S.b[s];
    if (!p || W(p) !== (g.S.t === "w")) return;
    const r = sqEl.getBoundingClientRect(), touch = e.pointerType !== "mouse";
    dragRef.current = { id: e.pointerId, from: s, piece: p, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, touch,
      gs: r.width * 1.3, off: touch ? -r.width * 0.75 : 0, started: false }; // on touch the piece floats above the finger
  };
  useEffect(() => {
    const endDrag = () => {
      document.body.classList.remove("dragging");
      document.querySelector(".sq.over")?.classList.remove("over");
    };
    const move = (e) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      d.px = e.clientX; d.py = e.clientY;
      if (!d.started) {
        if (Math.hypot(d.px - d.x, d.py - d.y) < (d.touch ? 8 : 4)) return;
        if (!canAct()) { dragRef.current = null; return; }
        d.started = true; document.body.classList.add("dragging");
        setG((p) => ({ ...p, sel: d.from, mv: p.L.filter((m) => m.f === d.from) }));
        setDrag({ piece: d.piece, from: d.from, gs: d.gs });
      }
      placeGhost();
      document.querySelector(".sq.over")?.classList.remove("over");
      document.elementFromPoint(d.px, d.py + d.off)?.closest(".sq")?.classList.add("over");
    };
    const up = (e) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.id) return;
      dragRef.current = null; endDrag();
      if (!d.started) return; // it was a plain tap → the click handler deals with it
      noClick.current = Date.now(); setDrag(null);
      const x = gRef.current, tgt = document.elementFromPoint(e.clientX, e.clientY + d.off)?.closest(".sq");
      if (!x || !tgt) return setG((p) => ({ ...p, sel: null, mv: [] }));
      const s = +tgt.dataset.s;
      if (s === d.from) return; // dropped back on its own square: stays selected
      let m = x.L.filter((mm) => mm.f === d.from && mm.t === s);
      if (!m.length && d.piece.toLowerCase() === "k") { const cm = x.L.find((mm) => mm.cs && mm.f === d.from && castleRook(mm) === s); if (cm) m = [cm]; }
      if (!m.length) return setG((p) => ({ ...p, sel: null, mv: [] }));
      if (m[0].pr) setG((p) => ({ ...p, promo: p.L.filter((mm) => mm.f === m[0].f && mm.t === m[0].t) }));
      else commitRef.current(m[0], true);
    };
    const cancel = (e) => { if (dragRef.current && e.pointerId === dragRef.current.id) { dragRef.current = null; endDrag(); setDrag(null); } };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
  }, []); // eslint-disable-line

  /* draw & resign */
  const doDraw = () => setG((p) => ({ ...p, ask: null, sel: null, mv: [], over: overInfo(p, { result: "d", reason: "agreed" }) }));
  const doResign = () => {
    if (g.online) { Net.post("/game/resign", { gid: g.gid }).catch(() => {}); upd({ ask: null, confirm: false }); return; }
    const loser = g.mode === "bot" ? g.me : g.S.t; // pass & play: the player to move resigns
    setG((p) => ({ ...p, ask: null, sel: null, mv: [], over: overInfo(p, { result: other(loser), reason: "resign" }) }));
  };
  const onDraw = () => {
    if (g.over || g.fresh) return;
    if (g.online) {
      if (g.draw && g.draw !== g.me) Net.post("/game/draw", { gid: g.gid, accept: true }).catch((e) => flash(e.message));
      else if (!g.draw) Net.post("/game/draw", { gid: g.gid }).then(() => flash("Draw offered")).catch((e) => flash(e.message));
    } else if (g.mode === "bot") {
      if (g.seq < 12) return flash("Too early for a draw — play a few more moves");
      const botEdge = -ev(g.S); // bot's advantage (centipawns) — it's the player's turn
      if (botEdge <= [220, 140, 70, 25][g.diff]) { doDraw(); } else flash("The bot declined the draw");
    } else upd({ ask: "draw" });
  };
  const answerDraw = (accept) => Net.post("/game/draw", { gid: g.gid, accept }).catch((e) => flash(e.message));

  /* friends actions */
  const addFriend = async (id) => {
    try { const r = await Net.post("/friends/add", { friendId: id }); flash(`${r.friend.name} added to your friends!`); return true; }
    catch (e) { flash(e.message); return false; }
  };
  const removeFriend = (f) => Net.post("/friends/remove", { friendId: f.id }).catch((e) => flash(e.message));
  const challenge = (fid) => Net.post("/challenge", { to: fid }).then(() => { setWaiting(fid); flash("Challenge sent — waiting for your friend…"); }).catch((e) => flash(e.message));
  const respond = (accept) => {
    const f = incoming.from; setIncoming(null);
    Net.post("/challenge/respond", { from: f.id, accept }).then((r) => r.game && onServerGame(r.game, true)).catch((e) => flash(e.message));
  };
  const leaveGame = () => { if (g.online && !g.over) { Net.post("/game/resign", { gid: g.gid }).catch(() => {}); upd({ confirm: false }); } else setG(null); };

  /* ---------- views ---------- */
  let view;
  if (!profile) {
    view = <Onboarding onDone={(p) => { saveProfile(p); setProfile(p); }} />;
  } else if (!g && screen === "profile") {
    view = <ProfileScreen profile={profile} update={updateProfile} onBack={() => setScreen("menu")} />;
  } else if (!g && screen === "friends") {
    view = <FriendsScreen profile={profile} friends={friends} status={netStatus} waiting={waiting} onBack={() => setScreen("menu")}
      onAdd={addFriend} onRemove={removeFriend} onChallenge={challenge} onLookup={(id) => Net.post("/player/lookup", { playerId: id })} onRetry={() => Net.reconnect(profile)} />;
  } else if (!g) {
    /* ----- menu ----- */
    const onlineCount = friends.filter((f) => f.online).length;
    view = (
      <div className="app">
        <img className="logo" src={`${BASE}logo.svg`} alt="Chess logo" width="84" height="84" />
        <h1 className="title">Chess</h1>
        <p className="tag">Take your time. <em>Well… {MOVE_TIME} seconds.</em></p>
        <div className="card menu">
          <button className="me" onClick={() => setScreen("profile")} aria-label="Open profile">
            <Avatar p={profile} size={48} />
            <span className="mi"><strong>{profile.name}</strong><small>ID {profile.id}</small></span>
            <Pills rating={profile.rating} points={profile.points} />
          </button>
          {!installed && pend === null && (
            <button className="btn install slim" onClick={install}>
              <span className="ic"><Icon n="download" /></span>
              <span className="tx"><strong>Install Chess</strong><small>Add to your home screen</small></span>
            </button>
          )}
          {pend !== null ? (
            <>
              <h3 className="pick">{DIFF[pend].label} — pick your side</h3>
              <button className="btn side-w" onClick={() => { setG(newGame("bot", pend, "w")); setPend(null); }}>
                <span className="ic"><Piece p="K" /></span><span className="tx"><strong>Play as White</strong><small>You move first</small></span>
              </button>
              <button className="btn side-b" onClick={() => { setG(newGame("bot", pend, "b")); setPend(null); }}>
                <span className="ic"><Piece p="k" /></span><span className="tx"><strong>Play as Black</strong><small>Bot opens the game</small></span>
              </button>
              <button className="btn ghost" onClick={() => setPend(null)}>← Back</button>
            </>
          ) : (
            <>
              <div className="levels">
                {DIFF.map((d, i) => (
                  <button key={d.label} className="btn lvl" title={d.desc} onClick={() => setPend(i)}>
                    <span className="ic"><Piece p={d.p.toUpperCase()} /></span>
                    <span className="tx"><strong>{d.label}</strong><small>+{BOT_REWARD[i]} pts</small></span>
                  </button>
                ))}
              </div>
              <button className="btn green" onClick={() => setScreen("friends")}>
                <span className="ic"><Icon n="bolt" /></span>
                <span className="tx"><strong>PLAY WITH FRIENDS</strong><small>Online · add friends by ID</small></span>
                {onlineCount > 0 && <span className="badge">{onlineCount}</span>}
              </button>
              <button className="btn" onClick={() => setG(newGame("friend", 0, null))}>
                <span className="ic"><Icon n="friends" /></span>
                <span className="tx"><strong>PASS &amp; PLAY</strong><small>Two players, one device</small></span>
              </button>
            </>
          )}
        </div>
        <div className="hint">{MOVE_TIME} seconds per move · every mode</div>
        {help && (
          <Modal title="Install Chess" sub={isIOS()
            ? "Tap the Share button in Safari, then choose “Add to Home Screen”."
            : "Open your browser menu and choose “Install app” or “Add to Home screen”."}>
            <button className="btn green center" onClick={() => setHelp(false)}>Got it</button>
          </Modal>
        )}
      </div>
    );
  } else {
    /* ----- game ----- */
    const f = g.me === "b";
    const top = f ? "w" : "b", bottom = f ? "b" : "w";
    const kingSq = g.chk ? g.S.b.indexOf(g.S.t === "w" ? "K" : "k") : -1;
    const low = g.time <= 10;
    const lvl = DIFF[g.diff];
    const fxMine = !!g.fx && !!g.me && g.me === other(g.fx.by);

    const who = (col) => { // name, rating and avatar shown on a player's plate
      if (g.online) { const pl = g.players[col]; return { name: col === g.me ? `${pl.name} (you)` : pl.name, rating: pl.rating, prof: pl }; }
      if (g.mode === "bot") return col === g.me ? { name: profile.name, rating: profile.rating, prof: profile }
        : { name: `Bot · ${titleCase(lvl.label)}`, rating: BOT_RATING[g.diff], piece: col === "w" ? lvl.p.toUpperCase() : lvl.p };
      return { name: col === "w" ? "White" : "Black", piece: col === "w" ? "K" : "k" };
    };
    const bar = (col) => {
      const w = who(col), isBot = g.mode === "bot" && g.me !== col, active = g.S.t === col && !g.over;
      return (
        <div className={`bar ${active ? "on" : ""}`}>
          <span className={`av ${w.prof ? "pf" : ""}`}>{w.prof ? <Avatar p={w.prof} size={42} /> : <Piece p={w.piece} />}</span>
          <span className="who">
            <strong>{w.name}{w.rating != null && <span className="rt"><Icon n="trophy" />{w.rating}</span>}</strong>
            <span className="caps">{g.caps[col].map((p, i) => <span key={i} className="mini"><Piece p={p} /></span>)}</span>
          </span>
          <span className={`clock ${active && !isBot ? (low ? "low" : "act") : ""}`}>
            {isBot ? (active && !g.paused ? "thinking…" : "—") : active ? fmt(g.time) : "—"}
            {active && !isBot && <i style={{ transform: `scaleX(${Math.max(g.time, 0) / MOVE_TIME})` }} />}
          </span>
        </div>
      );
    };

    const opp = g.online ? g.players[other(g.me)].name : "";
    const status = g.over ? "Game over" : g.notice ? g.notice : g.chk ? "Check!"
      : g.online ? (g.S.t === g.me ? "Your move" : `${opp}'s move`)
      : g.mode === "bot" ? (botTurn ? "Bot is thinking…" : "Your move") : g.S.t === "w" ? "White to move" : "Black to move";

    const castleTargets = new Set(g.sel !== null && g.S.b[g.sel]?.toLowerCase() === "k" ? g.mv.filter((m) => m.cs).map(castleRook) : []);
    const squares = [];
    let fxs = null; // timing/direction of the capture animation (victim is knocked along the attacker's path)
    if (g.fx && g.last) {
      const dsp = (x) => (f ? 63 - x : x), a0 = dsp(g.last[0]), a1 = dsp(g.last[1]);
      const mdx = (a1 & 7) - (a0 & 7), mdy = (a1 >> 3) - (a0 >> 3);
      fxs = { dl: g.noAnim ? "0s" : `${(captureDur(Math.hypot(mdx, mdy)) * 0.72).toFixed(2)}s`, gx: Math.sign(mdx), gy: Math.sign(mdy) || (g.fx.by === "w" ? -1 : 1) };
    }
    for (let i = 0; i < 64; i++) {
      const s = f ? 63 - i : i, r = s >> 3, c = s & 7, p = g.S.b[s];
      const mv = g.mv.find((m) => m.t === s);
      const cl = ["sq", (r + c) & 1 ? "d" : "l"];
      if (g.last?.includes(s)) cl.push("lm");
      if (g.sel === s) cl.push("sel");
      if (s === kingSq) cl.push("chk");
      if (castleTargets.has(s)) cl.push("cs");
      if (mv) cl.push(p || mv.e ? "cap" : "mvd");
      const file = "abcdefgh"[c], rank = 8 - r;
      const disp = (x) => (f ? 63 - x : x);
      const slideFrom = (from, isCap) => {
        const fi = disp(from), dx = (fi & 7) - (i & 7), dy = (fi >> 3) - (i >> 3);
        return { "--dx": dx, "--dy": dy, "--dur": `${(isCap ? captureDur : moveDur)(Math.hypot(dx, dy)).toFixed(2)}s` };
      };
      let slide;
      if (!g.fresh) {
        if (g.last && g.last[1] === s && !g.noAnim) slide = slideFrom(g.last[0], !!g.fx);
        else if (g.rook && g.rook[1] === s) slide = slideFrom(g.rook[0]);
      }
      squares.push(
        <div key={s} data-s={s} className={cl.join(" ")} onClick={() => onSq(s)} role="gridcell"
          aria-label={`${file}${rank}${p ? (W(p) ? " white " : " black ") + NAMES[p.toLowerCase()] : ""}`}>
          {i % 8 === 0 && <span className="co r">{rank}</span>}
          {i > 55 && <span className="co f">{file}</span>}
          {p && <div className={`pw ${slide ? "mv" : ""} ${drag && drag.from === s ? "held" : ""}`} style={slide}><Piece p={p} /></div>}
          {fxs && g.fx.sq === s && (
            <div key={g.fx.id} className={`fx ${fxMine ? "mine" : ""}`} style={{ "--dl": fxs.dl, "--gx": fxs.gx, "--gy": fxs.gy }}>
              <div className="victim"><Piece p={g.fx.piece} /></div>
              <span className="ring" />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => <i key={d} className="pt" style={{ "--a": `${d + ((g.fx.id * 17) % 30)}deg` }} />)}
            </div>
          )}
        </div>
      );
    }

    const o = g.over, st = g.settled;
    view = (
      <div className="app game">
        <div className="hd">
          <button className="sm" onClick={() => (g.over || g.fresh ? setG(null) : upd({ confirm: true }))}><Icon n="back" />Menu</button>
          <h2>{g.online ? "Online" : g.mode === "bot" ? lvl.label : "Pass & Play"}</h2>
          {g.online
            ? <span className="sp" />
            : <button className="sm" onClick={() => upd({ paused: true })} aria-label="Pause"><span className="pb" aria-hidden="true" />Pause</button>}
        </div>

        <div className="bw">
          {bar(top)}
          <div className="frame"><div className={`grid ${fxs ? (g.fx.id % 2 ? "hitA" : "hitB") : ""}`} style={fxs ? { "--dl": fxs.dl, "--amp": fxMine ? "4px" : "2px" } : undefined} onPointerDown={onDown} role="grid" aria-label="Chess board">{squares}</div></div>
          {bar(bottom)}
          <div className={`st ${g.chk || g.notice || (low && running) ? "red" : ""}`} role="status" aria-live="polite">{status}</div>
          <div className="acts">
            <button className="abtn" onClick={onDraw} disabled={!!g.over || g.fresh || botTurn || (g.online && g.draw === g.me)}>
              <Icon n="draw" />{g.online && g.draw === g.me ? "Offered…" : g.online && g.draw ? "Accept draw" : "Draw"}
            </button>
            <button className="abtn flag" onClick={() => upd({ ask: "resign" })} disabled={!!g.over || g.fresh}><Icon n="flag" />Resign</button>
          </div>
        </div>

        {g.paused && (
          <Modal title="Game Paused" sub={`Chess · ${g.mode === "bot" ? lvl.label : "Pass & Play"}`} label="Game Paused">
            <button className="btn green" onClick={() => upd({ paused: false })}><span className="ic"><Icon n="play" /></span><span className="tx"><strong>Continue</strong></span></button>
            <button className="btn" onClick={() => setG(newGame(g.mode, g.diff, g.me))}><span className="ic"><Icon n="restart" /></span><span className="tx"><strong>Restart</strong></span></button>
            <button className="btn" onClick={() => (g.fresh ? setG(null) : upd({ paused: false, confirm: true }))}><span className="ic"><Icon n="home" /></span><span className="tx"><strong>Home</strong></span></button>
          </Modal>
        )}
        {g.confirm && !g.paused && !o && (
          <Modal title={g.online ? "Resign the game?" : "Leave the game?"} sub={g.online ? "You will lose this game." : "Your current game will be lost."}>
            <button className="btn green" onClick={() => upd({ confirm: false })}><span className="ic"><Piece p="N" /></span><span className="tx"><strong>Stay</strong></span></button>
            <button className="btn" onClick={leaveGame}><span className="ic"><Icon n={g.online ? "flag" : "leave"} /></span><span className="tx"><strong>{g.online ? "Resign" : "Leave"}</strong></span></button>
          </Modal>
        )}
        {g.ask === "resign" && !o && (
          <Modal title="Resign?" sub={g.mode === "friend" ? `${g.S.t === "w" ? "White" : "Black"} will lose this game.` : "You will lose this game."}>
            <button className="btn danger" onClick={doResign}><span className="ic"><Icon n="flag" /></span><span className="tx"><strong>Resign</strong></span></button>
            <button className="btn green" onClick={() => upd({ ask: null })}><span className="ic"><Piece p="N" /></span><span className="tx"><strong>Keep playing</strong></span></button>
          </Modal>
        )}
        {g.ask === "draw" && !o && (
          <Modal title="Agree to a draw?" sub="Both players accept a draw.">
            <button className="btn green" onClick={doDraw}><span className="ic"><Icon n="draw" /></span><span className="tx"><strong>Draw</strong></span></button>
            <button className="btn" onClick={() => upd({ ask: null })}><span className="ic"><Icon n="close" /></span><span className="tx"><strong>Keep playing</strong></span></button>
          </Modal>
        )}
        {g.online && g.draw && g.draw !== g.me && !o && !g.promo && (
          <Modal title="Draw offer" sub={`${opp} offers a draw`}>
            <button className="btn green" onClick={() => answerDraw(true)}><span className="ic"><Icon n="draw" /></span><span className="tx"><strong>Accept draw</strong></span></button>
            <button className="btn" onClick={() => answerDraw(false)}><span className="ic"><Icon n="close" /></span><span className="tx"><strong>Decline</strong></span></button>
          </Modal>
        )}
        {drag && (
          <div className="dragghost" style={{ width: drag.gs, height: drag.gs }} ref={(el) => { ghostRef.current = el; if (el) placeGhost(); }}>
            <Piece p={drag.piece} />
          </div>
        )}
        {g.promo && !g.over && (
          <Modal title="Promote your pawn" sub="Choose a piece">
            <div className="pr">
              {["q", "r", "b", "n"].map((x) => (
                <button key={x} onClick={() => commit(g.promo.find((m) => m.pr === x))} aria-label={`Promote to ${NAMES[x]}`}>
                  <Piece p={g.S.t === "w" ? x.toUpperCase() : x} />
                </button>
              ))}
            </div>
          </Modal>
        )}
        {o && (
          <Modal title={o.kind === "draw" ? "A draw" : o.kind === "win" ? "Victory!" : "Good game"} sub={o.text}>
            {st && (
              <div className="rew">
                {st.points > 0 && <span><Coin size={20} /> +{st.points} points</span>}
                <span><Icon n="trophy" /> Rating {profile.rating} <b className={st.delta >= 0 ? "g" : "r"}>({sign(st.delta)})</b></span>
              </div>
            )}
            {g.online ? (
              <button className="btn green" onClick={() => { setG(null); setScreen("friends"); }}><span className="ic"><Icon n="friends" /></span><span className="tx"><strong>Back to friends</strong></span></button>
            ) : (
              <button className="btn green" onClick={() => setG(newGame(g.mode, g.diff, g.me))}><span className="ic"><Icon n="restart" /></span><span className="tx"><strong>Play again</strong></span></button>
            )}
            <button className="btn" onClick={() => setG(null)}><span className="ic"><Icon n="home" /></span><span className="tx"><strong>Home</strong></span></button>
          </Modal>
        )}
      </div>
    );
  }

  return (
    <>
      <PieceDefs />
      {view}
      {incoming && (
        <Modal title="Challenge!" sub={`${incoming.from.name} (${incoming.from.rating}) wants to play a game`}>
          <div className="chal-av"><Avatar p={incoming.from} size={84} /></div>
          <button className="btn green" onClick={() => respond(true)}><span className="ic"><Icon n="check" /></span><span className="tx"><strong>Accept</strong></span></button>
          <button className="btn" onClick={() => respond(false)}><span className="ic"><Icon n="close" /></span><span className="tx"><strong>Decline</strong></span></button>
        </Modal>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
