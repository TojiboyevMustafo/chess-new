// Game rules shared by the client AND the online server (one source of truth).
import { legal, mk, inCheck, insuf } from "./engine.js";

export const MOVE_TIME = 30; // seconds per move
export const other = (c) => (c === "w" ? "b" : "w");
export const REASON = {
  checkmate: "Checkmate", stalemate: "Stalemate", draw: "Draw", resign: "Resignation",
  timeout: "Ran out of time", "timeout-check": "Time ran out while in check", abandon: "Opponent left the game", agreed: "Draw by agreement",
};

// Plays move m on position S. Returns the new position + everything the UI/server needs.
export function playMove(S, m, hm = 0) {
  const cap = S.b[m.t] || (m.e ? (S.t === "w" ? "p" : "P") : null);
  const nS = mk(S, m), L = legal(nS), chk = inCheck(nS);
  const nhm = cap || S.b[m.f].toLowerCase() === "p" ? 0 : hm + 1;
  const h = S.t === "w" ? 56 : 0;
  const rook = m.cs ? ((m.t & 7) === 6 ? [h + 7, h + 5] : [h, h + 3]) : null;
  let end = null;
  if (!L.length) end = chk ? { result: S.t, reason: "checkmate" } : { result: "d", reason: "stalemate" };
  else if (nhm >= 100 || insuf(nS.b)) end = { result: "d", reason: "draw" };
  return { S: nS, L, chk, cap, capSq: m.e ? m.t + (S.t === "w" ? 8 : -8) : m.t, rook, hm: nhm, end };
}

// The 30 seconds ran out: the turn passes (if the player is in check they lose on time instead).
export function passTurnS(S) {
  if (inCheck(S)) return { end: { result: other(S.t), reason: "timeout-check" } };
  const nS = { ...S, t: other(S.t), ep: -1 }, L = legal(nS);
  return { S: nS, L, chk: inCheck(nS), end: L.length ? null : { result: "d", reason: "stalemate" } };
}
