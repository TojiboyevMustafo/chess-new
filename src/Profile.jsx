import { useRef, useState } from "react";
import { Avatar, FREE, PEOPLE, PREMIUM, isFree } from "./avatars.jsx";
import { Icon, Coin } from "./Icons.jsx";
import { newProfile } from "./store.js";
import { tgName } from "./telegram.js";

// Crop to a centred square and shrink so the photo is tiny (fast to sync to friends).
function resizeImage(file, size = 128) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const s = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Could not read that image")); };
    img.src = url;
  });
}

/* ---------- choose avatar: own photo (+), free gifts, premium (points) ---------- */
export function AvatarPicker({ profile, onPick, onBuy, onClose }) {
  const [ask, setAsk] = useState(null);
  const [err, setErr] = useState("");
  const file = useRef(null);
  const owned = (id) => isFree(id) || profile.unlocked.includes(id);

  const upload = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    try { onPick({ avatar: "img", photo: await resizeImage(f) }); } catch (x) { setErr(x.message); }
  };

  return (
    <div className="ov"><div className="card sheet" role="dialog" aria-label="Choose avatar">
      <div className="sheet-hd">
        <h3>Choose your avatar</h3>
        <button className="x" onClick={onClose} aria-label="Close"><Icon n="close" /></button>
      </div>
      <div className="ptsline"><Coin size={20} /><strong>{profile.points}</strong> points</div>
      {err && <p className="err">{err}</p>}

      <h4>Your photo</h4>
      <div className="agrid">
        <button className="at plus" onClick={() => file.current.click()}>
          <span className="pl"><Icon n="plus" /></span><small>Add photo</small>
        </button>
        {profile.photo && (
          <button className={`at ${profile.avatar === "img" ? "on" : ""}`} onClick={() => onPick({ avatar: "img" })}>
            <Avatar p={{ avatar: "img", photo: profile.photo }} size={60} /><small>My photo</small>
          </button>
        )}
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={upload} />

      <h4>Free gifts · Animals <span className="freetag">FREE</span></h4>
      <div className="agrid">
        {FREE.map((a) => (
          <button key={a.id} className={`at ${profile.avatar === a.id ? "on" : ""}`} onClick={() => onPick({ avatar: a.id })}>
            <Avatar p={{ avatar: a.id }} size={60} />
          </button>
        ))}
      </div>

      <h4>Free gifts · People <span className="freetag">FREE</span></h4>
      <div className="agrid">
        {PEOPLE.map((a) => (
          <button key={a.id} className={`at ${profile.avatar === a.id ? "on" : ""}`} onClick={() => onPick({ avatar: a.id })}>
            <Avatar p={{ avatar: a.id }} size={60} />
          </button>
        ))}
      </div>

      <h4>Unlock with points</h4>
      <div className="agrid">
        {[...PREMIUM].sort((a, b) => a.cost - b.cost).map((a) => owned(a.id) ? (
          <button key={a.id} className={`at ${profile.avatar === a.id ? "on" : ""}`} onClick={() => onPick({ avatar: a.id })}>
            <Avatar p={{ avatar: a.id }} size={60} /><small>{a.name}</small>
          </button>
        ) : (
          <button key={a.id} className="at locked" onClick={() => setAsk(a)}>
            <span className="dim"><Avatar p={{ avatar: a.id }} size={60} /></span>
            <span className="lk"><Icon n="lock" /></span>
            <small className="price"><Coin size={14} />{a.cost}</small>
          </button>
        ))}
      </div>

      {ask && (
        <div className="ov inner"><div className="card ask">
          <Avatar p={{ avatar: ask.id }} size={84} />
          <h3>{ask.name}</h3>
          {profile.points >= ask.cost ? (
            <>
              <p>Unlock this avatar for <b>{ask.cost}</b> points?</p>
              <button className="btn green" onClick={() => { onBuy(ask); setAsk(null); }}><span className="ic"><Coin size={26} /></span><span className="tx"><strong>Unlock for {ask.cost}</strong></span></button>
            </>
          ) : (
            <p>You need <b>{ask.cost - profile.points}</b> more points. Win games against the bot or your friends to earn them!</p>
          )}
          <button className="btn ghost" onClick={() => setAsk(null)}>{profile.points >= ask.cost ? "Not now" : "OK"}</button>
        </div></div>
      )}
    </div></div>
  );
}

/* ---------- first launch: create profile ---------- */
export function Onboarding({ onDone }) {
  const [name, setName] = useState(tgName()); // inside Telegram: start with the Telegram first name
  const [avatar, setAvatar] = useState(`f${1 + Math.floor(Math.random() * 6)}`);
  const [photo, setPhoto] = useState(null);
  const [pick, setPick] = useState(false);
  const draft = { avatar, photo, points: 0, unlocked: [] };

  return (
    <div className="app">
      <img className="logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="72" height="72" />
      <h1 className="title small">Welcome!</h1>
      <p className="tag">Create your player profile</p>
      <div className="card prof">
        <button className="bigav" onClick={() => setPick(true)} aria-label="Change avatar">
          <Avatar p={draft} size={112} /><span className="edit"><Icon n="camera" /></span>
        </button>
        <input className="nm" placeholder="Your name" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
        <p className="hintp">You'll get your own <b>player ID</b> so friends can find you.</p>
        <div className="gift"><Coin size={22} /> Welcome gift: <b>50 points</b></div>
        <button className="btn green" onClick={() => onDone({ ...newProfile(name.trim() || "Player", avatar, photo) })}>
          <span className="ic"><Icon n="play" /></span><span className="tx"><strong>Start playing</strong></span>
        </button>
      </div>
      {pick && <AvatarPicker profile={draft} onClose={() => setPick(false)}
        onPick={(x) => { setAvatar(x.avatar); if (x.photo) setPhoto(x.photo); setPick(false); }} onBuy={() => {}} />}
    </div>
  );
}

/* ---------- profile screen ---------- */
export function ProfileScreen({ profile, update, onBack }) {
  const [name, setName] = useState(profile.name);
  const [pick, setPick] = useState(false);
  const [copied, setCopied] = useState(false);
  const commit = () => { const n = name.trim() || profile.name; setName(n); if (n !== profile.name) update({ name: n }); };
  const copy = () => {
    navigator.clipboard?.writeText(profile.id).catch(() => {});
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };
  const s = profile.stats;

  return (
    <div className="app">
      <div className="hd">
        <button className="sm" onClick={onBack}><Icon n="back" />Back</button>
        <h2>Profile</h2><span className="sp" />
      </div>
      <div className="card prof" style={{ marginTop: 14 }}>
        <button className="bigav" onClick={() => setPick(true)} aria-label="Change avatar">
          <Avatar p={profile} size={112} /><span className="edit"><Icon n="camera" /></span>
        </button>
        <input className="nm" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        <button className="idbox" onClick={copy}>
          <small>YOUR PLAYER ID</small><strong>{profile.id}</strong>
          <span><Icon n={copied ? "check" : "copy"} />{copied ? "Copied!" : "Copy"}</span>
        </button>
        <p className="hintp">Share this ID — friends add you with it and can challenge you to a game.</p>
        <div className="stats">
          <div><Icon n="trophy" /><strong>{profile.rating}</strong><small>Rating</small></div>
          <div><Coin size={24} /><strong>{profile.points}</strong><small>Points</small></div>
          <div><strong className="g">{s.w}</strong><small>Wins</small></div>
          <div><strong>{s.d}</strong><small>Draws</small></div>
          <div><strong className="r">{s.l}</strong><small>Losses</small></div>
        </div>
        <button className="btn" onClick={() => setPick(true)}><span className="ic"><Icon n="user" /></span><span className="tx"><strong>Change avatar</strong><small>Free gifts &amp; unlockable ones</small></span></button>
      </div>
      {pick && (
        <AvatarPicker profile={profile} onClose={() => setPick(false)}
          onPick={(x) => { update(x); setPick(false); }}
          onBuy={(a) => update((p) => ({ ...p, points: p.points - a.cost, unlocked: [...p.unlocked, a.id], avatar: a.id }))} />
      )}
    </div>
  );
}
