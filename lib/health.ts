import { q } from "./db";
import { databaseUrl } from "./dbUrl";

/**
 * What a new copy of the site still needs before anyone can come in, in plain words for whoever deployed it.
 * Shown on /enter in place of the sign-in form while anything is missing. Names settings only, never values.
 */
export async function setupProblems(unclaimed: boolean): Promise<string[]> {
  const out: string[] = [];
  if (!databaseUrl()) {
    out.push("Connect a database: in Vercel, open the project, then Storage, Create Database, Neon, and connect it to this project. Then redeploy (Deployments, the ⋯ menu, Redeploy).");
  } else {
    const ok = await q(`select 1 from settings limit 1`).then(() => true, () => false);
    if (!ok) out.push("The database is connected but its tables aren't set up yet. Redeploy once (Deployments, the ⋯ menu, Redeploy) and they're added.");
  }
  if ((process.env.SESSION_SECRET ?? "").length < 32)
    out.push("Add SESSION_SECRET in Vercel (Settings, Environment Variables): a long random string, at least 32 characters. Then redeploy.");
  if (unclaimed && !process.env.SETUP_CODE?.trim())
    out.push("Add SETUP_CODE in Vercel (Settings, Environment Variables): the invite code you'll give the new owner. Then redeploy.");
  return out;
}
