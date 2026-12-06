import { notFound } from "next/navigation";
import { FamilyOrderEditor } from "@/components/FamilyOrderEditor";
import { getSession, isAdmin } from "@/lib/auth";
import { findRoot } from "@/lib/featured";
import { loadFamily } from "@/lib/family";
import { storedOrder, unplaced } from "@/lib/familyOrder";

export const dynamic = "force-dynamic";

/** Family order: the order of Home's Everyone list, the sign-in picker, and the people offered first when tagging. */
export default async function FamilyOrderPage() {
  if (!isAdmin(await getSession())) notFound();
  const [f, rootPerson] = await Promise.all([loadFamily(), findRoot()]);
  const o = await storedOrder();
  const name = (id: number) => f.byId.get(id)?.name ?? "";
  const live = (ids: number[]) => ids.filter((id) => f.byId.has(id)).map((id) => ({ id, name: name(id) }));
  const extra = rootPerson && f.byId.has(rootPerson.id) ? unplaced(f, rootPerson.id, o) : [];
  const placed = new Set([...o.main, ...o.earlier]);
  const others = f.people.filter((p) => !placed.has(p.id)).map((p) => ({ id: p.id, name: p.name }));
  return (
    <div className="admin-page narrow">
      <div className="page-head">
        <h1 className="display">Family order</h1>
        <p>The order of Everyone on Home, the sign-in screen, and the people offered first when tagging. Everyone not listed shows under Partners and extended family.</p>
      </div>
      <FamilyOrderEditor main={[...live(o.main), ...live(extra)]} earlier={live(o.earlier)} others={others} />
    </div>
  );
}
