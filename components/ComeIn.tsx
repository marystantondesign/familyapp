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

/** Come in: the family password, then "Who's here?" (only people who can sign in). */
export function ComeIn({ next, changed }: { next: string; changed?: boolean }) {
  const site = useSite();
  const [password, setPassword] = useState("");
  const [people, setPeople] = useState<Pickable[] | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [setup, setSetup] = useState(false);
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
