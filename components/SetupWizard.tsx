"use client";
import { useState } from "react";
import { TreeMark } from "./TreeMark";

type Pronoun = "she" | "he" | "they";
const STEPS = [
  ["Invite code", "From the person who set it up"],
  ["Your sign-in", "Email and admin password"],
  ["Family password", "The one everyone shares"],
  ["Your family", "The leader and the site name"],
] as const;

async function post(body: unknown) {
  const res = await fetch("/api/enter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "That didn't work. Try again.");
  return out;
}

/**
 * Setting up a new site, one step at a time: the invite code, the owner's admin sign-in, the family password
 * (lib/claim), then the family leader and site name (lib/setup), then a "ready" screen with an invite to send.
 * A site that was claimed but not finished starts at step 4 (start = 3) with the admin password already known.
 */
export function SetupWizard({ start = 0, adminPassword: known = "", onCancel }: { start?: number; adminPassword?: string; onCancel?: () => void }) {
  const [step, setStep] = useState(start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState(known);
  const [showPw, setShowPw] = useState(false);
  const [familyPassword, setFamilyPassword] = useState("");
  const [yourName, setYourName] = useState("");
  const [leaderName, setLeaderName] = useState("");
  const [leaderIsMe, setLeaderIsMe] = useState(false);
  const [callThem, setCallThem] = useState("");
  const [pronoun, setPronoun] = useState<Pronoun>("she");
  const [siteName, setSiteName] = useState("");
  const [copied, setCopied] = useState(false);

  const leader = callThem.trim() || (leaderIsMe ? yourName : leaderName).trim().split(" ")[0] || "";
  const Their = { she: "Her", he: "His", they: "Their" }[pronoun];
  const name = siteName.trim() || "Your family site";

  async function run(fn: () => Promise<void>) {
    setError(""); setBusy(true);
    try { await fn(); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }
  const back = () => { setError(""); setStep((s) => Math.max(start, s - 1)); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0) return run(async () => { await post({ claim: { code }, checkCode: true }); setStep(1); });
    if (step === 1) {
      if (adminPassword.trim().length < 8) return setError("Use at least 8 characters for your admin password.");
      setError(""); return setStep(2);
    }
    if (step === 2) return run(async () => {
      const pw = adminPassword.trim(), fam = familyPassword.trim();
      if (fam.length < 6) throw new Error("Use at least 6 characters for the family password.");
      if (fam === pw) throw new Error("Make the family password different from your admin password. Everyone will know the family one.");
      await post({ claim: { code, email, adminPassword: pw, adminConfirm: pw, familyPassword: fam, familyConfirm: fam } });
      setStep(3);
    });
    if (step === 3) return run(async () => {
      await post({ password: adminPassword.trim(), setup: { yourName, leaderName, leaderIsMe, callThem, pronoun, siteName } });
      setStep(4);
    });
  };

  const host = typeof window === "undefined" ? "" : window.location.host;
  const invite = `Our family site is up! Photos, birthdays and ${leader ? `${leader}’s` : "our"} stories, all in one place.\nGo to ${host}${familyPassword ? ` and use the password: ${familyPassword.trim()}` : " and use the family password."}`;

  return (
    <div className="setup">
      <aside className="setup-side">
        <div className="setup-brand"><TreeMark size={34} onDark /> <span>Family App</span></div>
        <ol className="setup-steps">
          {STEPS.map(([label, sub], i) => {
            const state = i < step ? "done" : i === step ? "current" : "next";
            return (
              <li key={label} className={`setup-step ${state}`} aria-current={state === "current" ? "step" : undefined}>
                <span className="setup-dot">{state === "done" ? "✓" : i + 1}</span>
                <span><strong>{label}</strong><small>{sub}</small></span>
              </li>
            );
          })}
        </ol>
        <p className="setup-foot">Takes about three minutes. You can change everything later in Settings.</p>
      </aside>

      <main className="setup-main">
        {step < 4 ? (
          <form className="setup-form" onSubmit={submit}>
            <span className="setup-eyebrow">Step {step + 1} of 4</span>
            {step === 0 && <>
              <h1>Welcome, Brooke. Let’s open your family site.</h1>
              <p className="setup-lede">Type the invite code I texted you. You’ll only need it once, and then you’ll set everything else up on your own.</p>
              <div className="field">
                <label htmlFor="su-code">Invite code</label>
                <input id="su-code" className="setup-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="FAMILY-0000-0000"
                  autoComplete="off" autoCapitalize="characters" spellCheck={false} required autoFocus />
                <span className="small muted">Capital letters or not, either works.</span>
              </div>
              <p className="small muted">If anything ever breaks, just text me. I kept a spare key so I can hop in and fix it.</p>
            </>}
            {step === 1 && <>
              <h1>Make your admin sign-in</h1>
              <p className="setup-lede">Only you use this. It lets you manage the site, the family tree and who can come in.</p>
              <div className="field">
                <label htmlFor="su-email">Your email</label>
                <input id="su-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required autoFocus />
              </div>
              <div className="field">
                <label htmlFor="su-admin">Admin password</label>
                <div className="setup-pw">
                  <input id="su-admin" type={showPw ? "text" : "password"} value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)}
                    autoComplete="new-password" required minLength={8} />
                  <button type="button" onClick={() => setShowPw(!showPw)} aria-pressed={showPw}>{showPw ? "Hide" : "Show"}</button>
                </div>
                <span className={`small ${adminPassword.trim().length >= 8 ? "setup-ok" : "muted"}`}>
                  {adminPassword.trim().length >= 8 ? "✓ At least 8 characters" : "At least 8 characters"}
                </span>
              </div>
            </>}
            {step === 2 && <>
              <h1>Pick the family password</h1>
              <p className="setup-lede">Everyone uses this one password to come in. Choose something easy to say over the phone to Grandpa.</p>
              <div className="field">
                <label htmlFor="su-family">Family password</label>
                <input id="su-family" value={familyPassword} onChange={(e) => setFamilyPassword(e.target.value)} autoComplete="off" spellCheck={false} required minLength={6} autoFocus />
                <span className="small muted">Shown on purpose, since you’ll be sharing it. At least 6 characters, and different from your admin password.</span>
              </div>
              <p className="setup-tip">Changing it later signs everyone out, and they come back in with the new one.</p>
            </>}
            {step === 3 && <>
              <h1>Who’s at the heart of your family?</h1>
              <div className="setup-grid">
                <div className="field">
                  <label htmlFor="su-you">Your name</label>
                  <input id="su-you" value={yourName} onChange={(e) => setYourName(e.target.value)} autoComplete="name" required maxLength={60} autoFocus />
                </div>
                <div className="field">
                  <label htmlFor="su-leader">Family leader</label>
                  <input id="su-leader" value={leaderIsMe ? yourName : leaderName} onChange={(e) => setLeaderName(e.target.value)} disabled={leaderIsMe}
                    placeholder="Their full name" maxLength={60} />
                  <label className="small setup-check"><input type="checkbox" checked={leaderIsMe} onChange={(e) => setLeaderIsMe(e.target.checked)} /> That’s me</label>
                </div>
                <div className="field">
                  <label htmlFor="su-call">The family calls them</label>
                  <input id="su-call" value={callThem} onChange={(e) => setCallThem(e.target.value)} placeholder="Grandma, Abuela, Papa" maxLength={40} />
                </div>
                <div className="field">
                  <span className="setup-label" id="su-pronoun">Her, his or their</span>
                  <div className="setup-seg" role="radiogroup" aria-labelledby="su-pronoun">
                    {([["she", "Her"], ["he", "His"], ["they", "Their"]] as const).map(([id, label]) => (
                      <button key={id} type="button" role="radio" aria-checked={pronoun === id} onClick={() => setPronoun(id)}>{label}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="field">
                <label htmlFor="su-site">Site name</label>
                <input id="su-site" value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="The Rivera Family" maxLength={60} />
              </div>
              <div className="setup-preview">
                <span>Your homepage will say</span>
                <strong>{leader ? `All of us, from one ${leader}.` : "All of us, in one place."}</strong>
                <small>Stories section: In {Their} Words</small>
              </div>
            </>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn btn-primary setup-go" disabled={busy}>{busy ? "One moment" : step === 3 ? "Open my family site" : "Continue"}</button>
            {step > start ? <button type="button" className="text-btn setup-back" onClick={back}>Back</button>
              : onCancel ? <button type="button" className="text-btn setup-back" onClick={onCancel}>Cancel</button> : null}
          </form>
        ) : (
          <div className="setup-form">
            <span className="setup-done" aria-hidden="true">✓</span>
            <h1>{name} is ready.</h1>
            <p className="setup-lede">Next, invite everyone. Send them the link and the family password.</p>
            <div className="setup-invite">
              <p>{invite}</p>
              <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(invite).then(() => setCopied(true))}>
                {copied ? "Copied" : "Copy invite message"}
              </button>
            </div>
            <a className="btn btn-primary setup-go" href="/people">Start building the family tree</a>
            <a className="text-btn setup-back" href="/">Go to the homepage</a>
          </div>
        )}
      </main>
    </div>
  );
}
