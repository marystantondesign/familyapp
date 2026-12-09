import Link from "next/link";
import type { Site } from "@/lib/site";

/**
 * The family tree before anyone is connected to the person at the top: their card, with dotted spaces for their
 * parents, a partner and children. The admin's spaces open Settings, Admin, Family tree on that person; everyone else
 * is told the admin adds people. A panel beside it walks through the steps, and asks the admin where they fit.
 */
export function EmptyTree({ root, site, admin, me, label }: {
  root: { id: number; name: string; avatarUrl: string | null }; site: Site; admin: boolean; me: { id: number; name: string } | null; label: string;
}) {
  const edit = `/admin/family?person=${root.id}`;
  const initials = root.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const who = site.leader ?? root.name.split(" ")[0];
  const Ghost = ({ text, size, primary }: { text: string; size: "pill" | "side" | "child"; primary?: boolean }) =>
    admin ? <Link href={edit} className={`et-ghost ${size}${primary ? " primary" : ""}`}><span className="et-plus" aria-hidden="true">+</span>{text}</Link>
      : <span className={`et-ghost ${size} quiet`} aria-hidden="true" />;
  return (
    <div className="et">
      <div className="et-main">
        <h1 className="et-title">Family tree</h1>
        <p className="muted">{admin ? "Every tree starts with one person. Tap a dotted space to add someone." : `The admin is adding the family to the tree. Check back soon.`}</p>
        <div className="et-tree">
          <Ghost text={`Add ${site.their} parents`} size="pill" />
          <span className="et-line v" />
          <div className="et-row">
            <Link href={`/people/${root.id}`} className="et-root">
              <span className="et-face">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {root.avatarUrl ? <img src={root.avatarUrl} alt="" /> : initials}
              </span>
              <span className="et-name">{root.name}</span>
              <span className="et-label">{site.leader && site.leader !== root.name.split(" ")[0] ? `${site.leader} · ` : ""}{label}</span>
            </Link>
            <span className="et-line h" />
            <Ghost text={`Add ${site.their} partner`} size="side" />
          </div>
          <span className="et-line v offset" />
          <span className="et-bracket offset" />
          <div className="et-kids offset">
            <Ghost text="Add a child" size="child" primary />
            <Ghost text="Add a child" size="child" />
            <Ghost text="Add a child" size="child" />
          </div>
        </div>
      </div>
      {admin && (
        <aside className="et-side">
          <section className="et-steps">
            <h2>Let’s grow your tree</h2>
            <ol>
              <li className="current"><span>1</span><span><strong>Add {who}’s children</strong><small>Then their partners</small></span></li>
              <li><span>2</span><span><strong>Add the grandchildren</strong><small>Under each of {site.their} children</small></span></li>
              <li><span>3</span><span><strong>Invite everyone</strong><small>Anyone on the tree can sign in</small></span></li>
            </ol>
          </section>
          {me && me.id !== root.id && (
            <section className="et-fit">
              <h2>Where do you fit, {me.name.split(" ")[0]}?</h2>
              <p>You’re on the site but not on the tree yet. Connect yourself to {who}, or to one of {site.their} children once they’re added.</p>
              <Link href={`/admin/family?person=${me.id}`} className="btn">Add my place in the tree</Link>
            </section>
          )}
        </aside>
      )}
    </div>
  );
}
