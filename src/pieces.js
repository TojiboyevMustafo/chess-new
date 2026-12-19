// Detailed SVG piece artwork (100x100 viewBox), drawn in the classic "outlined + shaded" style.
// Colours come from the <PieceDefs/> gradients and CSS vars (see App.css).
const BASE =
  '<path d="M24 79h52l3 6H21z"/><path d="M19 85h62c2 0 3 1 3 3v1c0 2-1 3-3 3H19c-2 0-3-1-3-3v-1c0-2 1-3 3-3z"/>';
const collar = (y, x1 = 33, x2 = 67) =>
  `<path d="M${x1 + 3} ${y}h${x2 - x1 - 6}c2 0 3.5 1.4 3.5 3.1s-1.5 3.1-3.5 3.1H${x1 + 3}c-2 0-3.5-1.4-3.5-3.1S${x1 + 1} ${y} ${x1 + 3} ${y}z"/>`;

export const PIECES = {
  p:
    '<path d="M40 46c0 15-9 21-13 33h46c-4-12-13-18-13-33z"/>' +
    collar(40, 33, 67) +
    '<circle cx="50" cy="26" r="11.5"/>' +
    '<path class="ln" d="M36 76c3-8 7-12 8-22"/>' + BASE,
  r:
    '<path d="M31 41h38l4 38H27z"/><path d="M33 33h34l2 8H31z"/>' +
    '<path d="M26 13h13v7h5v-7h12v7h5v-7h13v21c0 1.1-.9 2-2 2H28c-1.1 0-2-.9-2-2z"/>' +
    '<path class="ln" d="M28 22h44M33 41h34M34 74l-1-30"/>' + BASE,
  b:
    '<path d="M41 62h18c0 8 6 12 10 17H31c4-5 10-9 10-17z"/>' + collar(55, 31, 69) +
    '<path d="M50 14c11 8 18 19 18 29 0 7-5 11-11 12H43c-6-1-11-5-11-12 0-10 7-21 18-29z"/>' +
    '<circle cx="50" cy="11" r="4.6"/>' +
    '<path class="sl" d="M52 23c6 5 9 12 8 19"/><path class="ln" d="M39 40c1-6 4-10 8-14M36 75c3-4 6-8 6-12"/>' + BASE,
  n:
    '<path d="M27 79c0-11 3-19 12-26-6 1-11 4-15 7-5-1-8-6-5-11 3-5 9-9 12-15l2-11 3-6 6 7c18-3 36 11 36 55z"/>' +
    '<path class="ln" d="M60 28c9 10 12 28 9 50M39 53c5-4 9-10 9-16"/>' +
    '<circle class="eye" cx="41" cy="33" r="2.8"/><circle class="eye" cx="20" cy="49" r="1.5"/>' +
    '<path class="sl" d="M23 55c3 1 6 0 9-1"/>' + BASE,
  q:
    '<path d="M24 30l11 30 3-32 8 30 4-34 4 34 8-30 3 32 11-30-6 41H30z"/>' + collar(66, 29, 71) +
    '<path d="M33 72h34l3 7H30z"/>' +
    '<circle cx="24" cy="28" r="4.6"/><circle cx="38" cy="23" r="4.6"/><circle cx="50" cy="19" r="4.6"/><circle cx="62" cy="23" r="4.6"/><circle cx="76" cy="28" r="4.6"/>' +
    '<path class="ln" d="M36 62l-2-24M46 60l-3-18" />' + BASE,
  k:
    '<path d="M31 66h38l4 13H27z"/>' + collar(59, 29, 71) +
    '<path d="M47 4h6v6h6v6h-6v14h-6V16h-6v-6h6z"/>' +
    '<path d="M50 29c-9-6-25-3-25 10 0 8 6 12 10 15-1 3-2 4-4 6h38c-2-2-3-3-4-6 4-3 10-7 10-15 0-13-16-16-25-10z"/>' +
    '<path class="sl" d="M50 29v10"/><path class="ln" d="M33 40c0-5 4-8 8-8M36 56l-2 4" />' + BASE,
};
