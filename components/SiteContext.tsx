"use client";
import { createContext, useContext } from "react";

/** The family's details (lib/site getSite) for client components, provided once in the root layout. */
export type SiteInfo = { name: string; shortName: string; leader: string | null; pronoun: "she" | "he" | "they"; their: string; storiesTitle: string };

const SiteContext = createContext<SiteInfo>({ name: "Family App", shortName: "Family App", leader: null, pronoun: "she", their: "her", storiesTitle: "In Her Words" });

export function SiteProvider({ value, children }: { value: SiteInfo; children: React.ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

/** The word under the family leader on the tree. */
export const rootLabel = (s: SiteInfo) => (s.pronoun === "he" ? "Patriarch" : s.pronoun === "they" ? "Family leader" : "Matriarch");
