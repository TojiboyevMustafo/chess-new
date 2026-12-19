import { useEffect, useState } from "react";
import { Avatar } from "./avatars.jsx";
import { Icon } from "./Icons.jsx";
import { ID_RE, ID_EXAMPLE, cleanInput, normId } from "./ids.js";

export function FriendsScreen({ profile, friends, status, waiting, onBack, onAdd, onRemove, onChallenge, onLookup }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState(null);   // { player, friend, self } | { error }
  const [looking, setLooking] = useState(false);
  const [busy, setBusy] = useState(false);
  const up = status === "online";
  const id = normId(text), valid = ID_RE.test(id);

  // As soon as a full ID (AB12345) is typed or pasted, look that player up and show their card.
  useEffect(() => {
    setFound(null);
    if (!valid || !up) return;
    let dead = false;
    setLooking(true);
    const t = setTimeout(async () => {
      try { const r = await onLookup(id); if (!dead) setFound(r); }
      catch (e) { if (!dead) setFound({ error: e.message }); }
      finally { if (!dead) setLooking(false); }
    }, 200);
    return () => { dead = true; clearTimeout(t); setLooking(false); };
  }, [id, valid, up]); // eslint-disable-line

  const add = async () => {
    if (!found?.player || busy) return;
    setBusy(true); const done = await onAdd(found.player.id); setBusy(false);
    if (done) { setText(""); setFound(null); }
  };
  const sorted = [...friends].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  const msg = {
    off: "The online server isn't connected, so players can't be found yet.",
    connecting: "Connecting to the game server…",
    offline: "Can't reach the game server. Retrying…",
    conflict: "Updating your player ID…",
  }[status];
  const f = found?.player;

  return (
    <div className="app">
      <div className="hd">
        <button className="sm" onClick={onBack}><Icon n="back" />Back</button>
        <h2>Friends</h2><span className="sp" />
      </div>
      <div className="card fr">
        <div className={`netbar ${up ? "up" : ""}`}><i />{up ? "Connected" : msg}</div>

        <div className="inp">
          <Icon n="search" />
          <input value={text} placeholder={`Friend's ID  (${ID_EXAMPLE})`} autoCapitalize="characters" autoComplete="off" spellCheck="false"
            onChange={(e) => setText(cleanInput(e.target.value))} onKeyDown={(e) => e.key === "Enter" && f && !found.friend && !found.self && add()} />
        </div>
        <p className="hintp left">Your ID: <b>{profile.id}</b> — type a friend's ID (2 letters + 5 digits).</p>

        {text.length === 7 && !valid && <div className="note bad">IDs look like <b>{ID_EXAMPLE}</b> — 2 letters, then 5 digits.</div>}
        {valid && up && looking && !found && <div className="note">Searching…</div>}
        {found?.error && <div className="note bad">No player found with ID <b>{id}</b>. Check the letters and numbers.</div>}
        {f && (
          <div className="found">
            <span className={`dotw ${f.online ? "on" : ""}`}><Avatar p={f} size={50} /></span>
            <span className="fi"><strong>{f.name}</strong>
              <small><Icon n="trophy" />{f.rating} · {f.online ? "Online" : "Offline"} · {f.id}</small>
            </span>
            {found.self ? <span className="tagpill">That's you</span>
              : found.friend ? <span className="tagpill ok"><Icon n="check" />Friends</span>
              : <button className="chal" onClick={add} disabled={busy}><Icon n="plus" />{busy ? "Adding…" : "Add friend"}</button>}
          </div>
        )}

        <h4 className="sect">Your friends{friends.length ? ` · ${friends.length}` : ""}</h4>
        {sorted.length === 0 ? (
          <div className="empty"><Icon n="friends" /><p>No friends yet.<br />Type a friend's ID above to find them.</p></div>
        ) : sorted.map((fr) => (
          <div key={fr.id} className="frow">
            <span className={`dotw ${fr.online ? "on" : ""}`}><Avatar p={fr} size={46} /></span>
            <span className="fi"><strong>{fr.name}</strong>
              <small><Icon n="trophy" />{fr.rating} · {fr.busy ? "In a game" : fr.online ? "Online" : "Offline"}</small>
            </span>
            <button className="chal" disabled={!up || !fr.online || fr.busy || waiting === fr.id} onClick={() => onChallenge(fr.id)}>
              <Icon n="bolt" />{waiting === fr.id ? "Waiting…" : "Play"}
            </button>
            <button className="rm" onClick={() => onRemove(fr)} aria-label={`Remove ${fr.name}`}><Icon n="trash" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
