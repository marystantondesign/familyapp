import { NextResponse, type NextRequest } from "next/server";
import { pickablePeople, resolveMe } from "@/lib/me";
import { adminAccount, familyPassword, roleForPassword } from "@/lib/auth";
import { q } from "@/lib/db";
import { pickerPhoto } from "@/lib/promPhoto";
import { claimSite, inviteCodeMatches, type ClaimBody } from "@/lib/claim";
import { isFirstRun, runSetup, type SetupBody } from "@/lib/setup";
import { cookieOptions, DEVICE_COOKIE, SESSION_COOKIE, signSession, verifySession } from "@/lib/session";

const LIMIT = 5;
const WINDOW = "15 minutes";

/**
 * Coming in: the family password first ({ password, check: true } returns the family list),
 * then "Who are you?" ({ password, personId }) signs this device in as that person. Only people who can sign in
 * (lib/signin) are offered or accepted; there's no way to add yourself.
 * A brand-new site (no people yet) with the admin password answers { setup: true } instead, and
 * { password, setup: {...} } adds the admin and the family leader (lib/setup) and signs the admin in.
 * Before all that, an unclaimed site takes { claim: {...} }: the invite code, the admin email and password, and the
 * family password (lib/claim). It answers { setup: true }, and setup goes on with the new admin password.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json()) as { password?: string; check?: boolean; personId?: number; setup?: SetupBody; claim?: ClaimBody; checkCode?: boolean };

  // Slow down guessing: five wrong passwords from one place in 15 minutes, then a wait.
  const key = (req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim();
  const [recent] = await q<{ n: number }>(`select count(*)::int as n from login_attempts where key = $1 and at > now() - $2::interval`, [key, WINDOW]);
  if ((recent?.n ?? 0) >= LIMIT)
    return NextResponse.json({ error: "Too many tries. Wait 15 minutes and try again." }, { status: 429 });

  // Step 1 of setup checks the invite code alone, so a wrong one shows up right away. Wrong codes count as tries.
  if (body.claim && body.checkCode) {
    if ((await adminAccount()).claimed) return NextResponse.json({ error: "This site already has an admin. Sign in with the family or admin password." }, { status: 409 });
    if (!inviteCodeMatches(body.claim.code ?? "")) {
      await q(`insert into login_attempts (key) values ($1)`, [key]);
      return NextResponse.json({ error: "That invite code didn't match." }, { status: 401 });
    }
    return NextResponse.json({ ok: true });
  }
  if (body.claim) {
    const out = await claimSite(body.claim);
    if ("error" in out) {
      if (out.status === 401) await q(`insert into login_attempts (key) values ($1)`, [key]);
      return NextResponse.json({ error: out.error }, { status: out.status });
    }
    await q(`delete from login_attempts where key = $1`, [key]);
    return NextResponse.json({ ok: true, setup: true });
  }

  const role = await roleForPassword(body.password ?? "");
  if (!role) {
    await q(`insert into login_attempts (key) values ($1)`, [key]);
    await q(`delete from login_attempts where at < now() - interval '1 day'`);
    await new Promise((r) => setTimeout(r, 800));
    const left = LIMIT - (recent?.n ?? 0) - 1;
    return NextResponse.json({ error: left > 0 ? "That password didn't match. Ask a family member for the current one." : "Too many tries. Wait 15 minutes and try again." }, { status: left > 0 ? 401 : 429 });
  }
  await q(`delete from login_attempts where key = $1`, [key]);
  const firstRun = role === "admin" && (await isFirstRun());
  if (body.check) {
    if (firstRun) return NextResponse.json({ ok: true, setup: true, people: [], photo: null });
    return NextResponse.json({ ok: true, people: await pickablePeople(), photo: await pickerPhoto() });
  }

  // Keep the same device id across re-entries so people can still remove what they added.
  const existing = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const did = existing?.did ?? req.cookies.get(DEVICE_COOKIE)?.value ?? crypto.randomUUID();
  const me = body.setup && firstRun ? await runSetup(body.setup, did) : await resolveMe(body);
  if ("error" in me) return NextResponse.json({ error: me.error }, { status: 400 });

  const res = NextResponse.json({ ok: true, name: me.name });
  res.cookies.set(SESSION_COOKIE, await signSession({ role, did, name: me.name, pid: me.id, v: (await familyPassword()).version }), { ...cookieOptions, maxAge: 60 * 60 * 24 * 365 });
  res.cookies.set(DEVICE_COOKIE, did, { ...cookieOptions, maxAge: 60 * 60 * 24 * 365 * 5 });
  return res;
}
