import { cache } from "react";
import { findRoot } from "./featured";
import { loadFamily, type Family } from "./family";
import { q } from "./db";
import { bloodRelatives } from "./signin";

/**
 * Family order is a list the admin sets, saved in settings (family_order) so it can be changed later (Admin, Family
 * order). "main" is the root person and her descendants, "earlier" her parents, brothers and sisters, and grandparents.
 * Blood relatives added later and not placed yet go at the end of main. Everyone else is "partners and extended
 * family". Used by Home's Everyone list, the sign-in picker, and the people offered first when tagging.
 */
export type StoredOrder = { main: number[]; earlier: number[] };

export async function storedOrder(): Promise<StoredOrder> {
  const [row] = await q<{ value: string | null }>(`select value from settings where key = 'family_order'`);
  if (row?.value) {
    try {
      const v = JSON.parse(row.value) as StoredOrder;
      if (Array.isArray(v.main) && Array.isArray(v.earlier)) return v;
    } catch { /* fall through and start empty */ }
  }
  // Nothing saved yet: everyone falls into place from the tree (see unplaced).
  return { main: [], earlier: [] };
}

export async function saveOrder(o: StoredOrder) {
  await q(`insert into settings (key, value, updated_at) values ('family_order', $1, now())
           on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(o)]);
}

/** Blood relatives who aren't in the saved order yet, oldest generation first. */
export function unplaced(f: Family, rootId: number, o: StoredOrder) {
  const placed = new Set([...o.main, ...o.earlier]);
  const blood = bloodRelatives(f, rootId);
  // Generation by generation from the root person, so a new grandchild lands after the grandchildren already there.
  const out: number[] = [];
  let level = [rootId];
  const seen = new Set(level);
  while (level.length) {
    for (const id of level) if (!placed.has(id) && blood.has(id)) out.push(id);
    const next: number[] = [];
    for (const p of level) for (const c of f.children(p)) if (!seen.has(c)) { seen.add(c); next.push(c); }
    level = next;
  }
  for (const s of f.siblings(rootId)) if (!placed.has(s) && !out.includes(s)) out.push(s);
  return out;
}

/** The full family order: The admin's list, with blood relatives not placed yet at the end of the main part. */
export async function familyOrder(): Promise<number[]> {
  const [f, rootPerson] = await Promise.all([loadFamily(), findRoot()]);
  const o = await storedOrder();
  const alive = (ids: number[]) => ids.filter((id) => f.byId.has(id));
  const extra = rootPerson && f.byId.has(rootPerson.id) ? unplaced(f, rootPerson.id, o) : [];
  return [...alive(o.main), ...extra, ...alive(o.earlier)];
}

/**
 * Everyone, for any list of people: the family order, then the root person's spouses and partners, then everyone else (those
 * in the most photos first). Never A to Z, except where someone picks A to Z (Home's Everyone list).
 */
export const peopleOrder = cache(async (): Promise<Map<number, number>> => {
  const [f, rootPerson, order, counts] = await Promise.all([loadFamily(), findRoot(), familyOrder(),
    q<{ id: number; n: number }>(`select person_id as id, count(*)::int as n from photo_people group by person_id`)]);
  const n = new Map(counts.map((c) => [c.id, c.n]));
  const ids = [...order, ...(rootPerson ? f.partners(rootPerson.id) : [])];
  const rest = f.people.map((p) => p.id).filter((id) => !ids.includes(id)).sort((a, b) => (n.get(b) ?? 0) - (n.get(a) ?? 0) || a - b);
  const rank = new Map<number, number>();
  for (const id of [...ids, ...rest]) if (!rank.has(id)) rank.set(id, rank.size);
  return rank;
});

/** Sort any list of people into peopleOrder. */
export async function inFamilyOrder<T extends { id: number }>(list: T[]): Promise<T[]> {
  const rank = await peopleOrder();
  return [...list].sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9) || a.id - b.id);
}
