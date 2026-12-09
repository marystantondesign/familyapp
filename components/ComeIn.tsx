"use client";
import { useSite } from "./SiteContext";
import { useState } from "react";
import { Icon } from "./Icon";
import { WhoPicker, type Pickable } from "./PersonPicker";

export function Sprig({ size = 48 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size * 1.6} viewBox="0 0 30 48" fill="none" stroke="var(--plum)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 46V10" />
      <path d="M15 14c-4-1-7-4-7-8 4 1 7 4 7 8zM15 14c4-1 7-4 7-8-4 1-7 4-7 8z" fill="var(--plum)" />
      <path d="M15 24c-4-1-7-4-7-8 4 1 7 4 7 8zM15 24c4-1 7-4 7-8-4 1-7 4-7 8z" fill="var(--plum)" />
      <path d="M15 4c-1.5 1.5-1.5 4 0 6 1.5-2 1.5-4.5 0-6z" fill="var(--plum)" />
    </svg>
  );
}

/**
 * Come in: the family password, then "Who's here?" (only people who can sign in).
 * A site nobody has claimed yet asks for the invite code first (Claim), then goes on to first-time setup.
 */
export function ComeIn({ next, changed, unclaimed }: { next: string; changed?: boolean; unclaimed?: boolean }) {
  const site = useSite();
  const [password, setPassword] = useState("");
  const [people, setPeople] = useState<Pickable[] | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [setup, setSetup] = useState(false);
  const [claiming, setClaiming] = useState(!!unclaimed);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function post(body: Record<string, unknown>) {
    const res = await fetch("/api/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password, ...body }) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "That didn't work. Try again.");
    return out;
  }

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const out = await post({ check: true });
      if (out.setup) { setSetup(true); setBusy(false); return; }
      setPeople(out.people);
      setPhoto(out.photo ?? null);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  async function pick(personId: number) {
    setError("");
    setBusy(true);
    try {
      await post({ personId });
      window.location.href = next;
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (claiming) return <Claim onClaimed={(adminPassword) => { setPassword(adminPassword); setClaiming(false); setSetup(true); }} />;

  if (setup) return <FirstRun password={password} onCancel={() => { setSetup(false); setPassword(""); }} />;

  if (people) {
    const back = <button type="button" className="text-btn" onClick={() => { setPeople(null); setPassword(""); setError(""); }}>Cancel</button>;
    return <WhoPicker people={people} photo={photo} busy={busy} error={error} onContinue={pick} cancel={back} />;
  }

  return (
    <form className="come-in" onSubmit={check}>
      <div className="come-in-head">
        <Sprig />
        <h1>{site.name}</h1>
        <p>Our photos, birthdays, and gatherings, all in one place.</p>
      </div>
      {changed && <p className="notice" role="status">The family password has changed. Ask a family member for the new one.</p>}
      <div className="field">
        <label htmlFor="pw">Family password</label>
        <div className="pw-field">
          <Icon name="lock" size={20} />
          <input id="pw" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} required autoFocus />
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary come-in-go" disabled={busy}>{busy ? "One moment" : "Continue"}</button>
    </form>
  );
}

/**
 * Claiming a brand-new site with the invite code: the owner's admin email and password, and the family password
 * everyone else will use (lib/claim). Only the first person with the code can do this.
 */
function Claim({ onClaimed }: { onClaimed: (adminPassword: string) => void }) {
  const [f, setF] = useState({ code: "", email: "", adminPassword: "", adminConfirm: "", familyPassword: "", familyConfirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (f.adminPassword.trim() !== f.adminConfirm.trim()) return setError("The two admin passwords don't match.");
    if (f.familyPassword.trim() !== f.familyConfirm.trim()) return setError("The two family passwords don't match.");
    setBusy(true);
    const res = await fetch("/api/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claim: f }) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) { setError(out.error ?? "That didn't work. Try again."); setBusy(false); return; }
    onClaimed(f.adminPassword.trim());
  }

  return (
    <form className="come-in" onSubmit={submit}>
      <div className="come-in-head">
        <Sprig />
        <h1>Set up your family site</h1>
        <p>Type the invite code you were given, then make your admin sign-in and the password your family will use.</p>
        <p className="small muted">The person who set up this site keeps a maintenance key, so they can always get in to fix things.</p>
      </div>
      <div className="field">
        <label htmlFor="cl-code">Invite code</label>
        <input id="cl-code" value={f.code} onChange={set("code")} autoComplete="off" autoCapitalize="characters" required autoFocus />
      </div>
      <div className="field">
        <label htmlFor="cl-email">Your email</label>
        <input id="cl-email" type="email" value={f.email} onChange={set("email")} autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="cl-admin">Your admin password</label>
        <span className="small muted">Just for you. It lets you manage the site. At least 8 characters.</span>
        <input id="cl-admin" type="password" value={f.adminPassword} onChange={set("adminPassword")} autoComplete="new-password" required minLength={8} />
      </div>
      <div className="field">
        <label htmlFor="cl-admin2">Type it again</label>
        <input id="cl-admin2" type="password" value={f.adminConfirm} onChange={set("adminConfirm")} autoComplete="new-password" required />
      </div>
      <div className="field">
        <label htmlFor="cl-family">Family password</label>
        <span className="small muted">The one you&apos;ll share with everyone. At least 6 characters. You can change it later.</span>
        <input id="cl-family" type="password" value={f.familyPassword} onChange={set("familyPassword")} autoComplete="off" required minLength={6} />
      </div>
      <div className="field">
        <label htmlFor="cl-family2">Type it again</label>
        <input id="cl-family2" type="password" value={f.familyConfirm} onChange={set("familyConfirm")} autoComplete="off" required />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary come-in-go" disabled={busy}>{busy ? "One moment" : "Continue"}</button>
    </form>
  );
}

/**
 * First-time setup: shown after the admin password on a site with nobody on it yet. Adds you and the family
 * leader, names the site, and signs you in; Family details has the rest.
 */
function FirstRun({ password, onCancel }: { password: string; onCancel: () => void }) {
  const [yourName, setYourName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [leaderIsMe, setLeaderIsMe] = useState(false);
  const [callThem, setCallThem] = useState("");
  const [pronoun, setPronoun] = useState<"she" | "he" | "they">("she");
  const [siteName, setSiteName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    const res = await fetch("/api/enter", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, setup: { yourName, leaderName, leaderIsMe, callThem, pronoun, siteName } }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) { setError(out.error ?? "That didn't work. Try again."); setBusy(false); return; }
    window.location.href = "/admin/details";
  }

  return (
    <form className="come-in" onSubmit={submit}>
      <div className="come-in-head">
        <Sprig />
        <h1>Welcome</h1>
        <p>You&apos;re the first one here. A few details and the site is yours. You can change any of this later in Settings.</p>
      </div>
      <div className="field">
        <label htmlFor="fr-you">Your name</label>
        <input id="fr-you" value={yourName} onChange={(e) => setYourName(e.target.value)} autoComplete="name" required autoFocus maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="fr-leader">The family leader</label>
        <span className="small muted">The person your family gathers around: a grandmother, grandfather, mom, dad, or uncle. The family tree starts with them.</span>
        {!leaderIsMe && <input id="fr-leader" value={leaderName} onChange={(e) => setLeaderName(e.target.value)} placeholder="Their full name" maxLength={60} />}
        <label className="small" style={{ display: "flex", alignItems: "center", gap: 8 }}><input type="checkbox" checked={leaderIsMe} onChange={(e) => setLeaderIsMe(e.target.checked)} /> That&apos;s me</label>
      </div>
      <div className="field">
        <label htmlFor="fr-call">What the family calls them</label>
        <input id="fr-call" value={callThem} onChange={(e) => setCallThem(e.target.value)} placeholder="Grandma, Mammaw, Papa" maxLength={40} />
      </div>
      <div className="field">
        <label htmlFor="fr-pronoun">Her, his, or their</label>
        <select id="fr-pronoun" value={pronoun} onChange={(e) => setPronoun(e.target.value as "she" | "he" | "they")}>
          <option value="she">Her (In Her Words)</option>
          <option value="he">His (In His Words)</option>
          <option value="they">Their (In Their Words)</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="fr-site">Site name</label>
        <input id="fr-site" value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="The Rivera Family" maxLength={60} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-primary come-in-go" disabled={busy}>{busy ? "One moment" : "Set up the site"}</button>
      <button type="button" className="text-btn" onClick={onCancel}>Cancel</button>
    </form>
  );
}
