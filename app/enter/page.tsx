import { ComeIn, Sprig } from "@/components/ComeIn";
import { adminAccount } from "@/lib/auth";
import { setupProblems } from "@/lib/health";

export const dynamic = "force-dynamic";

export default async function EnterPage({ searchParams }: { searchParams: Promise<{ next?: string; changed?: string }> }) {
  const { next, changed } = await searchParams;
  const { claimed } = await adminAccount();
  const problems = await setupProblems(!claimed);
  if (problems.length) return (
    <div className="come-in">
      <div className="come-in-head">
        <Sprig />
        <h1>Almost ready</h1>
        <p>The site is live. {problems.length === 1 ? "One more thing" : "A few more things"} to finish in Vercel:</p>
      </div>
      <ol style={{ display: "grid", gap: 12, paddingLeft: 20, lineHeight: 1.5 }}>
        {problems.map((p) => <li key={p}>{p}</li>)}
      </ol>
    </div>
  );
  return <ComeIn next={next?.startsWith("/") && !next.startsWith("//") ? next : "/"} changed={changed === "1"} unclaimed={!claimed} />;
}
