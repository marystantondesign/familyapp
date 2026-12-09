"use client";
import { useSite } from "./SiteContext";
import { useState } from "react";
import { Icon } from "./Icon";
import { WhoPicker, type Pickable } from "./PersonPicker";
import { TreeMark } from "./TreeMark";
import { SetupWizard } from "./SetupWizard";

/** The mark above the sign-in form. */
export function Sprig({ size = 56 }: { size?: number }) {
  return <TreeMark size={size} />;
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

  if (unclaimed) return <SetupWizard />;

  if (setup) return <SetupWizard start={3} adminPassword={password} onCancel={() => { setSetup(false); setPassword(""); }} />;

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
