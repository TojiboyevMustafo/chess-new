// Tiny client for the online server (see /server). Everything online is optional:
// without a server the game still works (bots + pass & play).
const DEV_URL = import.meta.env.DEV ? `${location.protocol === "https:" ? "https:" : "http:"}//${location.hostname}:8787` : "";
const BASE = (import.meta.env.VITE_SERVER_URL || DEV_URL).replace(/\/$/, "");
export const ONLINE_CONFIGURED = !!BASE;

let es = null, cred = null, timer = null, alive = false;
const subs = new Set();
const emit = (t, d) => subs.forEach((f) => f(t, d));
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

export async function post(path, body = {}) {
  if (!BASE || !cred) throw new Error("Not connected to the server");
  const r = await fetch(`${BASE}/api${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, id: cred.id, secret: cred.secret }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || "Request failed"); e.status = r.status; throw e; }
  return j;
}

const pub = (p) => ({ name: p.name, avatar: p.avatar, photo: p.photo, rating: p.rating, points: p.points });

export async function connect(profile) {
  if (!BASE) { emit("status", "off"); return; }
  alive = true; cred = { id: profile.id, secret: profile.secret };
  emit("status", "connecting");
  try { await post("/register", pub(profile)); }
  catch (e) {
    if (!alive) return;
    if (e.status === 409) { emit("status", "conflict"); return; }
    if (e.status === 400) { emit("status", "rejected"); return; } // e.g. an out-of-date server that does not know the new ID format
    emit("status", "offline");
    timer = setTimeout(() => connect(profile), 5000); // keep trying quietly
    return;
  }
  if (!alive) return;
  es = new EventSource(`${BASE}/api/events?id=${cred.id}&secret=${cred.secret}`);
  es.onopen = () => emit("status", "online");
  es.onerror = () => emit("status", "offline");
  for (const t of ["hello", "friends", "challenge", "challenge-cancel", "game", "reward", "toast", "declined"])
    es.addEventListener(t, (e) => emit(t, JSON.parse(e.data)));
}

export function disconnect() { alive = false; clearTimeout(timer); es?.close(); es = null; cred = null; }
export const reconnect = (profile) => { disconnect(); return connect(profile); };
export const syncProfile = (p) => post("/profile", pub(p)).catch(() => {});
