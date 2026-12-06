"use client";
import { useEffect } from "react";

/**
 * Adds the photo's share code (?k=...) to the address bar, so a link someone copies and texts shows that photo in
 * the preview. Links typed or guessed without it only get the plain Family App card.
 */
export function ShareKey({ k }: { k: string | null }) {
  useEffect(() => {
    if (!k) return;
    const u = new URL(window.location.href);
    if (u.searchParams.get("k") === k) return;
    u.searchParams.set("k", k);
    window.history.replaceState(window.history.state, "", u.toString());
  }, [k]);
  return null;
}
