import { timingSafeEqual } from "node:crypto";
import { adminAccount } from "./auth";
import { q } from "./db";
import { hashPassword } from "./password";

/**
 * Claiming a brand-new site: whoever has the invite code (SETUP_CODE in the environment) chooses the admin email
 * and password and the family password. That happens once: after it, the invite code does nothing, and the
 * admin signs in with their own password. Nothing secret has to go in the environment beyond the code.
 */
export type ClaimBody = { code?: string; email?: string; adminPassword?: string; adminConfirm?: string; familyPassword?: string; familyConfirm?: string };

export function inviteCodeMatches(code: string) {
  const want = (process.env.SETUP_CODE ?? "").trim();
  if (!want) return false;
  const a = Buffer.from(code.trim().toUpperCase());
  const b = Buffer.from(want.toUpperCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function claimSite(b: ClaimBody): Promise<{ ok: true } | { error: string; status: number }> {
  if ((await adminAccount()).claimed) return { error: "This site already has an admin. Sign in with the family or admin password.", status: 409 };
  if (!process.env.SETUP_CODE?.trim()) return { error: "This site has no invite code yet. Ask the person who set it up.", status: 400 };
  if (!inviteCodeMatches(b.code ?? "")) return { error: "That invite code didn't match.", status: 401 };

  const email = (b.email ?? "").trim().toLowerCase();
  const admin = (b.adminPassword ?? "").trim();
  const family = (b.familyPassword ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: "Type your email address.", status: 400 };
  if (admin.length < 8) return { error: "Use at least 8 characters for your admin password.", status: 400 };
  if (admin !== (b.adminConfirm ?? "").trim()) return { error: "The two admin passwords don't match.", status: 400 };
  if (family.length < 6) return { error: "Use at least 6 characters for the family password.", status: 400 };
  if (family !== (b.familyConfirm ?? "").trim()) return { error: "The two family passwords don't match.", status: 400 };
  if (family === admin) return { error: "Make the family password different from your admin password. Everyone will know the family one.", status: 400 };

  // Only the first claim wins, even if two arrive at once.
  const won = await q<{ key: string }>(
    `insert into settings (key, value, updated_at) values ('admin_password_hash', $1, now()) on conflict (key) do nothing returning key`,
    [hashPassword(admin)]);
  if (!won.length) return { error: "This site already has an admin. Sign in with the family or admin password.", status: 409 };
  const save = (key: string, value: string) =>
    q(`insert into settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()`, [key, value]);
  await save("admin_email", email);
  await save("family_password_hash", hashPassword(family));
  await save("family_password_version", "1");
  return { ok: true };
}
