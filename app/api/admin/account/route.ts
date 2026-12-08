import { NextResponse } from "next/server";
import { badRequest, familyPassword, getSession, isAdmin, isAdminPassword, unauthorized } from "@/lib/auth";
import { q } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password";

/** Change the admin's own email or password (settings admin_email, admin_password_hash). Needs the current admin password. */
export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return unauthorized();
  if (!isAdmin(s)) return NextResponse.json({ error: "Only the admin can change this." }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { current?: string; email?: string; password?: string; confirm?: string };
  if (!(await isAdminPassword((b.current ?? "").trim()))) return badRequest("Your current admin password didn't match.");
  const save = (key: string, value: string) =>
    q(`insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()`, [key, value]);

  const email = (b.email ?? "").trim().toLowerCase();
  if (email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return badRequest("That email doesn't look right.");
  }
  const pw = (b.password ?? "").trim();
  if (pw) {
    if (pw.length < 8) return badRequest("Use at least 8 characters.");
    if (pw !== (b.confirm ?? "").trim()) return badRequest("The two passwords don't match.");
    if (checkPassword(pw, (await familyPassword()).hash)) return badRequest("Pick something different from the family password.");
  }
  if (email) await save("admin_email", email);
  if (pw) await save("admin_password_hash", hashPassword(pw));
  return NextResponse.json({ ok: true });
}
