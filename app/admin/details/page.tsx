import Link from "next/link";
import { notFound } from "next/navigation";
import { FamilyDetailsForm } from "@/components/FamilyDetailsForm";
import { Icon } from "@/components/Icon";
import { getSession, isAdmin } from "@/lib/auth";
import { findRoot } from "@/lib/featured";
import { displayName } from "@/lib/names";
import { listPeople } from "@/lib/data";
import { getSite } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Family details (admin only): what makes the site this family's own. */
export default async function FamilyDetailsPage() {
  if (!isAdmin(await getSession())) notFound();
  const [site, people, root] = await Promise.all([getSite(), listPeople(), findRoot()]);
  return (
    <div className="admin-page narrow">
      <Link href="/you" className="back-link"><Icon name="chevronLeft" size={16} /> Settings</Link>
      <div className="page-head">
        <h1 className="display">Family details</h1>
        <p>The name of the site and the person your family gathers around. Anything left blank uses the words shown in gray.</p>
      </div>
      <FamilyDetailsForm
        saved={site.saved}
        people={people.map((p) => ({ id: p.id, name: displayName(p.name) }))}
        leaderId={root?.id ?? null}
        defaults={{ leader: site.leader, homeTitle: site.homeTitle, homeSubtitle: site.homeSubtitle }}
      />
    </div>
  );
}
