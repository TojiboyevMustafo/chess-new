import { PIECES } from "./pieces.js";

// 6 free gift avatars — everyone can pick these.
export const FREE = [
  { id: "f1", e: "🐼", c: ["#dfe9cf", "#8fa86b"] },
  { id: "f2", e: "🦊", c: ["#ffd9b0", "#e0813a"] },
  { id: "f3", e: "🐸", c: ["#d3efb5", "#5fa13a"] },
  { id: "f4", e: "🐱", c: ["#ffe6c2", "#d99a52"] },
  { id: "f5", e: "🐵", c: ["#f4dcc0", "#a8744a"] },
  { id: "f6", e: "🐧", c: ["#cfe3f5", "#4f7fae"] },
];

// Premium avatars — unlocked with points (prices kept close together, top one is 1000).
export const PREMIUM = [
  { id: "p1", name: "Bronze Knight", cost: 100, piece: "n", c: ["#f0c9a0", "#9a5a2e"], e: ["#fff1e0", "#e1b88c"], ring: "#d99a5b" },
  { id: "p2", name: "Silver Bishop", cost: 200, piece: "b", c: ["#dfe6ee", "#6f7c8f"], e: ["#ffffff", "#cfd6e0"], ring: "#c9d2de" },
  { id: "p3", name: "Emerald Rook", cost: 300, piece: "r", c: ["#6fe0a8", "#0f6a49"], e: ["#f4fff8", "#b7eed3"], ring: "#7ee8b4", stars: true },
  { id: "p4", name: "Ruby Queen", cost: 450, piece: "q", c: ["#ff8aa0", "#8d1230"], e: ["#fff3f5", "#ffc1cd"], ring: "#ff9db0", rays: true },
  { id: "p5", name: "Sapphire King", cost: 600, piece: "k", c: ["#7fb2ff", "#1c3f9e"], e: ["#f2f7ff", "#bcd3ff"], ring: "#9cc1ff", rays: true, stars: true },
  { id: "p6", name: "Golden Queen", cost: 800, piece: "q", c: ["#ffe08a", "#b8741a"], e: ["#fffbe6", "#ffd35e"], ring: "#ffd35e", rays: true, stars: true },
  { id: "p8", name: "Astronaut", cost: 250, emoji: "👨‍🚀", c: ["#6f7dff", "#1a1f6b"], ring: "#b4bdff", stars: true },
  { id: "p9", name: "Wizard", cost: 400, emoji: "🧙", c: ["#b98aff", "#3b1a7a"], ring: "#dcc2ff", stars: true, rays: true },
  { id: "p10", name: "Prince", cost: 650, emoji: "🤴", c: ["#ffd88a", "#a8601a"], ring: "#ffd35e", rays: true, stars: true },
  { id: "p11", name: "Princess", cost: 650, emoji: "👸", c: ["#ff9fd2", "#8a1a5c"], ring: "#ffb8de", rays: true, stars: true },
  { id: "p7", name: "Grandmaster", cost: 1000, piece: "k", c: ["#33224d", "#0b0716"], e: ["#fff6c9", "#f0b429"], ring: "#f0b429", rays: true, stars: true, shine: true, rayc: "rgba(255,214,102,.2)" },
];

// 6 more free gift avatars — people.
export const PEOPLE = [
  { id: "f7", e: "👦", c: ["#ffe3c2", "#e29a52"] },
  { id: "f8", e: "👧", c: ["#ffd6e6", "#e0709f"] },
  { id: "f9", e: "👨", c: ["#d8e4f5", "#5a7fb4"] },
  { id: "f10", e: "👩", c: ["#f3dcf5", "#b46ab9"] },
  { id: "f11", e: "🧔", c: ["#e6dccb", "#97724a"] },
  { id: "f12", e: "👳", c: ["#d6efe0", "#4d9a72"] },
];
export const ALL_FREE = [...FREE, ...PEOPLE];
export const isFree = (id) => ALL_FREE.some((f) => f.id === id);
export const findPremium = (id) => PREMIUM.find((p) => p.id === id);

const STAR = "M0-5 1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4z";
const STARS = [[19, 24, 1], [81, 19, .8], [85, 72, 1.1], [15, 76, .7], [50, 9, .6]];

function Premium({ a, size }) {
  const id = `pa-${a.id}`;
  return (
    <svg className="avt" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ "--st": "#2a2018", "--ln": "#bfae88", "--eye": "#2a2018" }}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a.c[0]} /><stop offset="1" stopColor={a.c[1]} /></linearGradient>
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={(a.e || ["#fff", "#ddd"])[0]} /><stop offset="1" stopColor={(a.e || ["#fff", "#ddd"])[1]} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><circle cx="50" cy="50" r="46" /></clipPath>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}>
        {a.rays && Array.from({ length: 14 }, (_, i) => (
          <path key={i} d="M50 50 44 -4H56Z" transform={`rotate(${i * (360 / 14)} 50 50)`} fill={a.rayc || "rgba(255,255,255,.17)"} />
        ))}
        <ellipse cx="50" cy="104" rx="52" ry="34" fill="rgba(0,0,0,.22)" />
        {a.shine && (
          <rect x="-40" y="-10" width="26" height="130" fill={`url(#${id}s)`} transform="rotate(20 50 50)">
            <animate attributeName="x" values="-40;120;120" keyTimes="0;.45;1" dur="3.6s" repeatCount="indefinite" />
          </rect>
        )}
      </g>
      {a.stars && STARS.map(([x, y, s], i) => <path key={i} d={STAR} transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity=".9" />)}
      {a.emoji ? (
        <text x="50" y="66" textAnchor="middle" fontSize="46" style={{ filter: "drop-shadow(0 2px 2px rgba(0,0,0,.35))" }}>{a.emoji}</text>
      ) : (
        <g transform="translate(50 55) scale(.6) translate(-50 -50)" fill={`url(#${id}e)`} stroke="#2a2018" strokeWidth="4.2" strokeLinejoin="round" strokeLinecap="round"
          dangerouslySetInnerHTML={{ __html: PIECES[a.piece] }} />
      )}
      <circle cx="50" cy="50" r="46.6" fill="none" stroke={a.ring} strokeWidth="3.4" />
      <circle cx="50" cy="50" r="42.8" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth=".8" />
    </svg>
  );
}

// p = anything with { avatar, photo } (a profile, or a friend entry from the server)
export function Avatar({ p, size = 44 }) {
  const box = { width: size, height: size };
  if (p.avatar === "img" && p.photo) return <img className="avt" src={p.photo} alt="" style={box} />;
  const pr = findPremium(p.avatar);
  if (pr) return <Premium a={pr} size={size} />;
  const f = ALL_FREE.find((x) => x.id === p.avatar) || FREE[0];
  return <div className="avt emo" style={{ ...box, fontSize: size * 0.54, background: `linear-gradient(145deg,${f.c[0]},${f.c[1]})` }}>{f.e}</div>;
}
