import { q } from "./db";
import { saveSite, type Pronoun } from "./site";

/** A brand-new site: nobody has been added yet, so no one can be picked under "Who are you?". */
export async function isFirstRun(): Promise<boolean> {
  const [row] = await q<{ n: number }>(`select count(*)::int as n from people`);
  return (row?.n ?? 0) === 0;
}

export type SetupBody = { yourName?: string; leaderName?: string; leaderIsMe?: boolean; callThem?: string; pronoun?: Pronoun; siteName?: string };

/**
 * First-time setup, with the admin password only, and only while the site has no people: adds the admin (who can
 * always sign in) and the family leader at the top of the tree, and saves the site name. Returns the admin's person.
 */
export async function runSetup(b: SetupBody, did: string): Promise<{ id: number; name: string } | { error: string }> {
  const clean = (v: unknown, max = 60) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const yourName = clean(b.yourName);
  const leaderName = b.leaderIsMe ? yourName : clean(b.leaderName);
  if (!yourName) return { error: "Type your name." };
  if (!leaderName) return { error: "Type the family leader's name, or check that it's you." };
  if (!b.leaderIsMe && leaderName.toLowerCase() === yourName.toLowerCase()) return { error: "If you're the family leader, check the box instead." };
  if (!(await isFirstRun())) return { error: "This site is already set up. Sign in and pick your name." };

  const [me] = await q<{ id: number; name: string }>(
    `insert into people (name, created_by_device, created_by_name, can_sign_in) values ($1, $2, $1, true) returning id, name`, [yourName, did]);
  const leader = b.leaderIsMe ? me
    : (await q<{ id: number }>(`insert into people (name, created_by_device, created_by_name) values ($1, $2, $3) returning id`, [leaderName, did, yourName]))[0];
  await q(`insert into settings (key, value) values ('tree_root_id', $1) on conflict (key) do update set value = excluded.value`, [String(leader.id)]);
  await saveSite({ site_name: clean(b.siteName), leader_name: clean(b.callThem, 40), leader_pronoun: b.pronoun ?? "she" });
  return me;
}
