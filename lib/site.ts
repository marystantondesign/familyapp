import { cache } from "react";
import { q } from "./db";
import { findRoot } from "./featured";
import { displayName } from "./names";

/**
 * The family's own details, set by the admin in Settings, Admin, Family details (settings table, keys below).
 * Everything personal on the site reads from here: the site name, the family leader (the person at the top of
 * the tree, and what the family calls them), and the homepage headline.
 */
export type Pronoun = "she" | "he" | "they";

export const SITE_KEYS = ["site_name", "site_short_name", "leader_name", "leader_pronoun", "home_title", "home_subtitle"] as const;
export type SiteKey = (typeof SITE_KEYS)[number];

export type Site = {
  /** "Family App" until the admin names the site, like "The Rivera Family". */
  name: string;
  /** Under the app icon on phones. */
  shortName: string;
  /** What the family calls the leader ("Mammaw"); their name from the tree when not set; null with no tree yet. */
  leader: string | null;
  pronoun: Pronoun;
  /** her, his, or their. */
  their: string;
  /** "In Her Words": the stories section, the leader's own answers. */
  storiesTitle: string;
  homeTitle: string;
  homeSubtitle: string;
  /** What's saved, for the admin form (empty where nothing is set). */
  saved: Record<SiteKey, string>;
};

const THEIR: Record<Pronoun, string> = { she: "her", he: "his", they: "their" };
const OBJECT: Record<Pronoun, string> = { she: "her", he: "him", they: "them" };
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** A name short enough for under a phone icon: "The Rivera Family" becomes "Rivera Family", then "Rivera" if still long. */
export function shortOf(name: string) {
  const n = name.replace(/^the\s+/i, "");
  return n.length > 14 ? n.split(" ")[0] : n;
}

export const getSite = cache(async (): Promise<Site> => {
  const rows = await q<{ key: string; value: string | null }>(`select key, value from settings where key = any($1::text[])`, [[...SITE_KEYS]])
    .catch(() => []);
  const saved = Object.fromEntries(SITE_KEYS.map((k) => [k, rows.find((r) => r.key === k)?.value?.trim() ?? ""])) as Record<SiteKey, string>;
  const root = saved.leader_name ? null : await findRoot().catch(() => null);
  const leader = saved.leader_name || (root ? displayName(root.name).split(" ")[0] : null);
  const pronoun = (["she", "he", "they"] as const).find((p) => p === saved.leader_pronoun) ?? "she";
  const their = THEIR[pronoun];
  const name = saved.site_name || "Family App";
  return {
    name,
    shortName: saved.site_short_name || shortOf(name),
    leader,
    pronoun,
    their,
    storiesTitle: `In ${cap(their)} Words`,
    homeTitle: saved.home_title || (leader ? `All of us, from one ${leader}.` : "All of us, in one place."),
    homeSubtitle: saved.home_subtitle || (leader
      ? `We honor ${OBJECT[pronoun]} by staying close with each other, remembering our past and growing futures together.`
      : "Staying close with each other, remembering our past and growing futures together."),
    saved,
  };
});

/** Save the admin's changes. Blank clears a setting so its default shows again. */
export async function saveSite(values: Partial<Record<SiteKey, string>>) {
  for (const k of SITE_KEYS) {
    if (values[k] === undefined) continue;
    const v = String(values[k]).trim().slice(0, k.startsWith("home_") ? 300 : 60);
    if (k === "leader_pronoun" && v && !["she", "he", "they"].includes(v)) continue;
    await q(`insert into settings (key, value, updated_at) values ($1, $2, now())
             on conflict (key) do update set value = excluded.value, updated_at = now()`, [k, v]);
  }
}
