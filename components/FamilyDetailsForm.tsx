"use client";
import { useState } from "react";
import type { SiteKey } from "@/lib/site";

// Same rule as lib/site shortOf (kept here so the form doesn't pull in server code).
const shortOf = (name: string) => { const n = name.replace(/^the\s+/i, ""); return n.length > 14 ? n.split(" ")[0] : n; };

type Props = {
  saved: Record<SiteKey, string>;
  people: { id: number; name: string }[];
  leaderId: number | null;
  defaults: { leader: string | null; homeTitle: string; homeSubtitle: string };
};

/** The Family details form. Everything saves together; a blank field goes back to its default. */
export function FamilyDetailsForm({ saved, people, leaderId, defaults }: Props) {
  const [v, setV] = useState(saved);
  const [leader, setLeader] = useState(leaderId ? String(leaderId) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: SiteKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setDone(false); setV({ ...v, [k]: e.target.value }); };
  const their = v.leader_pronoun === "he" ? "His" : v.leader_pronoun === "they" ? "Their" : "Her";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    const res = await fetch("/api/admin/details", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...v, leader_id: leader ? Number(leader) : null }),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "That didn't save. Try again.");
    setDone(true);
    window.location.assign("/admin/details");
  }

  return (
    <form className="card form-grid" onSubmit={submit}>
      <h2>The site</h2>
      <div className="field">
        <label htmlFor="fd-name">Site name</label>
        <input id="fd-name" value={v.site_name} onChange={set("site_name")} placeholder="Family App" maxLength={60} />
        <span className="small muted">In the header, the browser tab, shared links, and the family calendar. For example, &quot;The Rivera Family&quot;.</span>
      </div>
      <div className="field">
        <label htmlFor="fd-short">Short name for phones</label>
        <input id="fd-short" value={v.site_short_name} onChange={set("site_short_name")} placeholder={shortOf(v.site_name || "Family App")} maxLength={20} />
        <span className="small muted">Shown under the icon when someone adds the site to their home screen.</span>
      </div>

      <h2>The family leader</h2>
      <p className="small muted">The person your family gathers around: a grandmother, grandfather, mom, dad, or uncle. The family tree grows from them, and the stories section holds their answers.</p>
      <div className="field">
        <label htmlFor="fd-leader">Who is it?</label>
        <select id="fd-leader" value={leader} onChange={(e) => { setDone(false); setLeader(e.target.value); }}>
          {!leader && <option value="">{people.length ? "Choose a person" : "Add people first (Add someone)"}</option>}
          {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="fd-call">What the family calls them</label>
        <input id="fd-call" value={v.leader_name} onChange={set("leader_name")} placeholder={defaults.leader ?? "Grandma, Mammaw, Papa, Uncle Joe"} maxLength={40} />
        <span className="small muted">Used in &quot;Have a memory of ...?&quot; and &quot;... through the years&quot;.</span>
      </div>
      <div className="field">
        <label htmlFor="fd-pronoun">Her, his, or their</label>
        <select id="fd-pronoun" value={v.leader_pronoun || "she"} onChange={set("leader_pronoun")}>
          <option value="she">Her (In Her Words)</option>
          <option value="he">His (In His Words)</option>
          <option value="they">Their (In Their Words)</option>
        </select>
        <span className="small muted">The stories section will be called &quot;In {their} Words&quot;.</span>
      </div>

      <h2>Homepage</h2>
      <div className="field">
        <label htmlFor="fd-title">Headline</label>
        <input id="fd-title" value={v.home_title} onChange={set("home_title")} placeholder={defaults.homeTitle} maxLength={120} />
      </div>
      <div className="field">
        <label htmlFor="fd-sub">Under the headline</label>
        <textarea id="fd-sub" rows={3} value={v.home_subtitle} onChange={set("home_subtitle")} placeholder={defaults.homeSubtitle} maxLength={300} />
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {done && <p role="status" className="small">Saved.</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Saving" : "Save family details"}</button>
    </form>
  );
}
