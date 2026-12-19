import { useState } from "react";
import { Avatar } from "./avatars.jsx";
import { Icon } from "./Icons.jsx";

export function FriendsScreen({ profile, friends, status, waiting, onBack, onAdd, onRemove, onChallenge }) {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const up = status === "online";
  const add = async () => {
    if (!id.trim() || busy) return;
    setBusy(true); const done = await onAdd(id.trim()); setBusy(false);
    if (done) setId("");
  };
  const sorted = [...friends].sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  const msg = {
    off: "Online play isn't available right now.",
    connecting: "Connecting to the game server…",
    offline: "Can't reach the game server. Retrying…",
    conflict: "Updating your player ID…",
  }[status];

  return (
    <div className="app">
      <div className="hd">
        <button className="sm" onClick={onBack}><Icon n="back" />Back</button>
        <h2>Friends</h2><span className="sp" />
      </div>
      <div className="card fr">
        <div className={`netbar ${up ? "up" : ""}`}><i />{up ? "Connected" : msg}</div>
        <div className="addrow">
          <div className="inp"><Icon n="search" />
            <input value={id} placeholder="Friend's ID" maxLength={6} autoCapitalize="characters" spellCheck="false"
              onChange={(e) => setId(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === "Enter" && add()} />
          </div>
          <button className="addbtn" onClick={add} disabled={!up || id.length < 6 || busy}><Icon n="plus" />Add</button>
        </div>
        <p className="hintp left">Your ID: <b>{profile.id}</b> — ask a friend for theirs.</p>

        {sorted.length === 0 ? (
          <div className="empty"><Icon n="friends" /><p>No friends yet.<br />Add someone by their ID to play together.</p></div>
        ) : sorted.map((f) => (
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
      </div>
    </div>
  );
}
