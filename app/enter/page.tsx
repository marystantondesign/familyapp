import { ComeIn } from "@/components/ComeIn";
import { adminAccount } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EnterPage({ searchParams }: { searchParams: Promise<{ next?: string; changed?: string }> }) {
  const { next, changed } = await searchParams;
  const { claimed } = await adminAccount();
  return <ComeIn next={next?.startsWith("/") && !next.startsWith("//") ? next : "/"} changed={changed === "1"} unclaimed={!claimed} />;
}
