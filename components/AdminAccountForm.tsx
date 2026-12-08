"use client";
import { useState } from "react";

/** The admin's own sign-in: email and admin password. */
export function AdminAccountForm({ email: saved }: { email: string }) {
  const [current, setCurrent] = useState("");
  const [email, setEmail] = useState(saved);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setDone(false);
    if (password.trim() && password.trim() !== confirm.trim()) return setError("The two passwords don't match.");
    setBusy(true);
    const res = await fetch("/api/admin/account", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current, email: email.trim() === saved ? "" : email, password, confirm }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "That didn't save. Try again.");
    setDone(true);
    setCurrent(""); setPassword(""); setConfirm("");
  }

  return (
    <form className="card form-grid" onSubmit={submit}>
      <div className="field">
        <label htmlFor="aa-email">Your email</label>
        <input id="aa-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aa-new">New admin password</label>
        <span className="small muted">Leave blank to keep the one you have.</span>
        <input id="aa-new" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aa-confirm">Type it again</label>
        <input id="aa-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="aa-current">Current admin password</label>
        <input id="aa-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {done && <p role="status"><strong>Saved.</strong></p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Saving" : "Save admin sign-in"}</button>
    </form>
  );
}
