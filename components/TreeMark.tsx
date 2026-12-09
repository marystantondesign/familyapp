/**
 * The site's mark: a tree with a round canopy. On light backgrounds a forest canopy with a vermilion trunk; on the
 * forest sidebar (onDark) a blush canopy with a cream trunk, like the app icon (public/icon.svg).
 */
export function TreeMark({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  const canopy = onDark ? "var(--blush)" : "var(--plum)";
  const trunk = onDark ? "#F6EFE6" : "var(--vermilion)";
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" fill="none">
      <circle cx="20" cy="15" r="11" fill={canopy} />
      <circle cx="13" cy="18" r="6" fill={canopy} />
      <circle cx="27" cy="18" r="6" fill={canopy} />
      <path d="M20 20v15M20 35l-5 3M20 35l5 3" stroke={trunk} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
