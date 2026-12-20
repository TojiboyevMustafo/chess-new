import { useEffect, useRef, useState } from "react";
import { Avatar } from "./avatars.jsx";
import { Icon } from "./Icons.jsx";
import { cleanInput, normId, ID_RE, ID_EXAMPLE } from "./ids.js";

export function FriendsScreen({ profile, friends, status, waiting, onBack, onAdd, onRemove, onChallenge, onLookup, onRetry }) {
  const [text, setText] = useState("");
  const [res, setRes] = useState(null); // what the search found (or why not)
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const up = status === "online";
  const key = normId(text);

  const search = (raw) => {
    const k = normId(raw);
    seq.current++; // ignore answers to older searches
    if (k.length < 7) return setRes(null);
    if (!ID_RE.test(k)) return setRes({ state: "shape" });
    if (k === profile.id) return setRes({ state: "self" });
    const known = friends.find((f) => f.id === k);
    if (known) return setRes({ state: "found", player: known, friend: true });
    if (!up) return setRes({ state: "offline" });
    const n = seq.current;
    setRes({ state: "loading" });
    onLookup(k)
      .then((r) => n === seq.current && setRes(r.self ? { state: "self" } : { state: "found", player: r.player, friend: r.friend }))
      .catch((e) => n === seq.current && setRes({ state: e.status === 404 && e.message === "Not found" ? "outdated" : e.status === 404 ? "none" : "error", msg: e.message }));
  };
  const change = (v) => { const t = cleanInput(v); setText(t); search(t); };
  useEffect(() => { if (text.length >= 7) search(text); }, [up]); // eslint-disable-line

  const add = async () => {
    setBusy(true); const done = await onAdd(key); setBusy(false);
    if (done) { setText(""); setRes(null); }
  };

  const sorted = [...friends].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  const msg = {
    off: "Online play isn't available — this build has no game-server address (VITE_SERVER_URL).",
    connecting: "Connecting to the game server…",
    offline: import.meta.env.DEV ? "Can't reach the game server. Start it with “npm run server” and check the address." : "Can't reach the game server. Retrying…",
    conflict: "Updating your player ID…",
    rejected: "The game server refused your ID — it is out of date. Redeploy the latest server/server.js.",
  }[status];
  const p = res?.player;

  return (
    <div className="app">
      <div className="hd">
        <button className="sm" onClick={onBack}><Icon n="back" />Back</button>
        <h2>Friends</h2><span className="sp" />
      </div>
      <div className="card fr">
        <div className={`netbar ${up ? "up" : ""}`}>
          <i /><span>{up ? "Connected" : msg}</span>
          {["offline", "connecting", "rejected"].includes(status) && <button className="retry" onClick={onRetry}>Retry</button>}
        </div>

        <div className="inp">
          <Icon n="search" />
          <input value={text} placeholder={ID_EXAMPLE} maxLength={9} inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck="false"
            onChange={(e) => change(e.target.value)} />
          <span className="cnt">{Math.min(text.length, 7)}/7</span>
        </div>
        <p className="hintp left">Your ID: <b>{profile.id}</b> — type a friend's ID (2 letters + 5 digits).</p>

        {res?.state === "loading" && <div className="note">Searching…</div>}
        {res?.state === "shape" && <div className="note bad">IDs look like <b>{ID_EXAMPLE}</b> — 2 letters and 5 digits.</div>}
        {res?.state === "self" && <div className="note bad">That's your own ID.</div>}
        {res?.state === "offline" && <div className="note bad">Can't search until the game server is connected.</div>}
        {res?.state === "none" && <div className="note bad">No player with ID <b>{key}</b>. Check the ID — or ask your friend to open the game once while online.</div>}
        {res?.state === "outdated" && <div className="note bad">The game server doesn't know this request — it is out of date. Redeploy the latest <b>server/server.js</b>.</div>}
        {res?.state === "error" && <div className="note bad">{res.msg}</div>}
        {res?.state === "found" && (
          <div className="found">
            <span className={`dotw ${p.online ? "on" : ""}`}><Avatar p={p} size={46} /></span>
            <span className="fi"><strong>{p.name}</strong><small><Icon n="trophy" />{p.rating} · {p.id}</small></span>
            {res.friend
              ? <span className="tagpill ok"><Icon n="check" />Friends</span>
              : <button className="chal" onClick={add} disabled={busy}><Icon n="plus" />Add friend</button>}
          </div>
        )}

        {sorted.length === 0 ? (
          <div className="empty"><Icon n="friends" /><p>No friends yet.<br />Type a friend's ID above to find them.</p></div>
        ) : (
          <>
            <div className="sect">Your friends</div>
            {sorted.map((f) => (
              <div key={f.id} className="frow">
                <span className={`dotw ${f.online ? "on" : ""}`}><Avatar p={f} size={46} /></span>
                <span className="fi"><strong>{f.name}</strong>
                  <small><Icon n="trophy" />{f.rating} · {f.busy ? "In a game" : f.online ? "Online" : "Offline"}</small>
                </span>
                <button className="chal" disabled={!up || !f.online || f.busy || waiting === f.id} onClick={() => onChallenge(f.id)}>
                  <Icon n="bolt" />{waiting === f.id ? "Waiting…" : "Play"}
                </button>
                <button className="rm" onClick={() => onRemove(f)} aria-label={`Remove ${f.name}`}><Icon n="trash" /></button>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
