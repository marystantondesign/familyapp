import { q } from "./db";
import { findRoot } from "./featured";
import { signGet } from "./r2";

/**
 * The small Polaroid on the sign-in picker: The root person's profile photo from photo storage, as a short-lived signed link.
 * Only sent after the family password checks out (or to someone signed in). No photo is kept in the code.
 */
export async function pickerPhoto(): Promise<string | null> {
  const rootPerson = await findRoot().catch(() => null);
  if (!rootPerson?.avatar_photo_id) return null;
  const [p] = await q<{ thumb_key: string }>(`select thumb_key from photos where id = $1 and deleted_at is null`, [rootPerson.avatar_photo_id]).catch(() => []);
  return p ? signGet(p.thumb_key) : null;
}
