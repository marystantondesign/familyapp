import type { ReactNode } from "react";
import { Icon } from "./Icon";

type Tone = "forest" | "blush" | "vermilion" | "sage";

/**
 * A page with nothing in it yet: a soft card that says what goes here and how to add the first one.
 * backdrop draws a faint picture of the page behind it (photo tiles or a month grid), so it reads as "empty", not broken.
 */
export function EmptyState({ icon, tone = "forest", title, children, actions, note, backdrop }: {
  icon: Parameters<typeof Icon>[0]["name"]; tone?: Tone; title: string; children: ReactNode; actions?: ReactNode; note?: ReactNode;
  backdrop?: "photos" | "month";
}) {
  return (
    <div className={`empty-state${backdrop ? ` has-backdrop ${backdrop}` : ""}`}>
      {backdrop && <div className="empty-backdrop" aria-hidden="true">{Array.from({ length: backdrop === "photos" ? 12 : 35 }, (_, i) => <span key={i} />)}</div>}
      <div className="empty-card">
        <span className={`empty-badge ${tone}`} aria-hidden="true"><Icon name={icon} size={36} /></span>
        <h2>{title}</h2>
        <p>{children}</p>
        {actions && <div className="empty-actions">{actions}</div>}
        {note && <p className="empty-note">{note}</p>}
      </div>
    </div>
  );
}
