// Player ID format: 2 letters + 5 digits, e.g.  AB12345   (shared by the app and the server)
export const ID_RE = /^[A-Z]{2}[0-9]{5}$/;
export const ID_EXAMPLE = "AB12345";

// What the user types in the box: upper-case, no spaces/dashes, "ID" prefix dropped, max 7 characters.
export function cleanInput(raw) {
  let t = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (t.length > 7 && t.startsWith("ID")) t = t.slice(2);
  return t.slice(0, 7);
}

// Forgiving lookup key: fixes look-alike mistakes (O↔0, I↔1, S↔5, B↔8, Z↔2) because we know
// positions 1-2 are letters and 3-7 are digits.
const TO_LETTER = { 0: "O", 1: "I", 5: "S", 8: "B", 2: "Z" };
const TO_DIGIT = { O: "0", I: "1", L: "1", S: "5", B: "8", Z: "2" };
export function normId(raw) {
  return [...cleanInput(raw)].map((c, i) => (i < 2 ? TO_LETTER[c] || c : TO_DIGIT[c] || c)).join("");
}
