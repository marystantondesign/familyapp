import { NextResponse } from "next/server";
import { badRequest, getSession, isAdmin, unauthorized } from "@/lib/auth";
import { setRoot } from "@/lib/familyAdmin";
import { saveSite, SITE_KEYS, type SiteKey } from "@/lib/site";

/** Family details (admin only): the site name, the family leader, and the homepage headline. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return unauthorized();
  if (!isAdmin(s)) return NextResponse.json({ error: "Only the admin can change the family details." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Partial<Record<SiteKey, string>> & { leader_id?: number | null };
  if (b.leader_id) {
    const problem = await setRoot(Number(b.leader_id));
    if (problem) return badRequest(problem);
  }
  const values: Partial<Record<SiteKey, string>> = {};
  for (const k of SITE_KEYS) if (typeof b[k] === "string") values[k] = b[k];
  await saveSite(values);
  return NextResponse.json({ ok: true });
}
