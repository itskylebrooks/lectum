/** The hand-drawn circle around the current page in the navigation. It is
 * drawn in like a pencil stroke each time it appears (see .tab-active-mark). */
export default function DrawnOval({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`tab-active-mark pointer-events-none absolute ${className}`.trim()}
      viewBox="0 0 106 50"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
    >
      <path
        pathLength={1}
        d="M24 7.5C40 2.5 70 2.5 87 8c15 5 16 28 1 34.5-17 6-52 6-70 1C3 38 3 15 24 7.5c6-2 13-2.8 20-3"
      />
    </svg>
  );
}
