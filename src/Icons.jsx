/* Line icons (24x24, rounded strokes) + the points coin. */
const ICONS = {
  play: '<path d="M8.2 5.6v12.8a1 1 0 0 0 1.5.86l10.3-6.4a1 1 0 0 0 0-1.72L9.7 4.74a1 1 0 0 0-1.5.86z"/>',
  restart: '<path d="M19.5 12.2a7.5 7.5 0 1 1-2.4-5.5"/><path d="M19.8 4.2v4.6h-4.6"/>',
  home: '<path d="M3.8 11.3 12 4l8.2 7.3"/><path d="M6 10v9.2h4.2v-5h3.6v5H18V10"/>',
  leave: '<path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10"/><path d="m15 8 4 4-4 4M19 12H9.5"/>',
  friends: '<circle cx="9" cy="8.4" r="3.2"/><path d="M3.4 19c.4-3.4 2.6-5.2 5.6-5.2s5.2 1.8 5.6 5.2"/><circle cx="17.2" cy="9.4" r="2.5"/><path d="M16.6 14.1c2.4 0 3.8 1.5 4.1 4.4"/>',
  download: '<path d="M12 4v10.5"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 19.5h14"/>',
  user: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c.6-4 3.3-6.2 7.2-6.2s6.6 2.2 7.2 6.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.9a2 2 0 0 0-2-2H6.9a2 2 0 0 0-2 2v6.6a2 2 0 0 0 2 2h1.6"/>',
  check: '<path d="m5 12.8 4.4 4.4L19 7.4"/>',
  trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0z"/><path d="M8 6.5H5.2c0 3 1.2 4.4 3.2 4.8M16 6.5h2.8c0 3-1.2 4.4-3.2 4.8M12 13.5v3.2M8.5 19.5h7M10 16.7h4"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  camera: '<path d="M4 8.6A1.6 1.6 0 0 1 5.6 7h2l1.2-1.8h6.4L16.4 7h2A1.6 1.6 0 0 1 20 8.6v8.8A1.6 1.6 0 0 1 18.4 19H5.6A1.6 1.6 0 0 1 4 17.4z"/><circle cx="12" cy="12.8" r="3.2"/>',
  bolt: '<path d="M13 3 5.5 13.2H11L10 21l7.5-10.2H12z"/>',
  search: '<circle cx="10.8" cy="10.8" r="5.8"/><path d="m15.2 15.2 4.3 4.3"/>',
  flag: '<path d="M6 20.5V4.5M6 5h11l-2.2 3.5L17 12H6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  draw: '<circle cx="12" cy="12" r="8.6"/><path d="M8.2 10.2h7.6M8.2 13.8h7.6"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7"/>',
};
export function Icon({ n }) {
  return <svg className={`ico ${n === "play" ? "solid" : ""}`} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] }} />;
}

export function Coin({ size = 18 }) {
  return (
    <svg className="coin" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#e0a021" /><circle cx="12" cy="12" r="8.4" fill="#f7cf5e" stroke="#b97a12" strokeWidth="1" />
      <path d="M12 6.6l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#b97a12" />
    </svg>
  );
}
