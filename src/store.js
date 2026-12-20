import { ID_RE } from "./ids.js";
// Local profile (saved on this device) + rating / reward rules.
export const BOT_RATING = [600, 1000, 1500, 1900];
export const BOT_REWARD = [10, 20, 35, 60]; // points for beating EASY / MEDIUM / HARD / PROFESSIONAL
export const WELCOME_POINTS = 50;
const KEY = "chess.profile.v1";
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I — easy to read out loud

const rnd = (n) => {
  const r = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(r, (x) => ABC[x % ABC.length]).join("");
};
export const genId = () => { // two letters + five digits, e.g. AB12345
  const b = crypto.getRandomValues(new Uint8Array(7)), L = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return L[b[0] % 26] + L[b[1] % 26] + Array.from(b.slice(2), (x) => x % 10).join("");
};
export const genSecret = () => rnd(28);

export const loadProfile = () => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p && !ID_RE.test(p.id)) { p.id = genId(); p.secret = genSecret(); localStorage.setItem(KEY, JSON.stringify(p)); } // old-style ID → new format
    return p;
  } catch { return null; }
};
export const saveProfile = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage full/blocked */ } };

export const newProfile = (name, avatar, photo) => ({
  id: genId(), secret: genSecret(), name, avatar, photo: photo || null,
  rating: 800, points: WELCOME_POINTS, unlocked: [], stats: { w: 0, l: 0, d: 0 }, applied: [],
});

// Elo: rating change for a player rated r against opp (score: 1 win, .5 draw, 0 loss)
export const elo = (r, opp, score, k = 24) => Math.round(k * (score - 1 / (1 + 10 ** ((opp - r) / 400))));
export const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
