import type { Metadata } from "next";
import Link from "next/link";
import { GoToEnter } from "./GoToEnter";
import { getSite } from "@/lib/site";

// The link preview in a text: "My prayers", the site name, and the Polaroid picture. Nothing private is on this page.
export async function generateMetadata(): Promise<Metadata> {
  const { name } = await getSite();
  return {
    title: "My prayers",
    description: name,
    openGraph: { title: "My prayers", description: name, siteName: name, type: "website", images: [{ url: "/og-prayer.png", width: 1200, height: 630, alt: `${name} prayer requests` }] },
    twitter: { card: "summary_large_image", title: "My prayers", description: name, images: ["/og-prayer.png"] },
  };
}

/** Someone who isn't signed in yet passes through here to the family password, then on to My prayers. */
export default async function SharePrayer({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const next = (await searchParams).tab === "mine" ? "/prayer?tab=mine" : "/prayer";
  const href = `/enter?next=${encodeURIComponent(next)}`;
  return (
    <div className="share-pass">
      <GoToEnter href={href} />
      <p>{(await getSite()).name}</p>
      <Link href={href} className="btn btn-primary">Come in</Link>
    </div>
  );
}
