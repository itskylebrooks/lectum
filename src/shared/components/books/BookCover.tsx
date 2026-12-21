interface BookCoverProps {
  title: string;
  author: string;
  thumbnailDataUrl?: string | null;
  accentSeed?: string;
  className?: string;
}

/** Cloth-bound cover colors for books without a cover image. Physical books
 * look the same in any room light, so one set serves both themes. */
const CLOTH_ACCENTS = [
  { bg: '#8c2f2b', title: '#f6e3da', author: '#ecd0c5' },
  { bg: '#3d5a4c', title: '#e4efe8', author: '#c9dccf' },
  { bg: '#2b3d57', title: '#dce6f3', author: '#bfcde1' },
  { bg: '#c98f4a', title: '#2a1a0c', author: '#3d2812' },
  { bg: '#5c4a6e', title: '#eee4f6', author: '#d8cbe6' },
  { bg: '#e3d6bd', title: '#2a2218', author: '#4a3d2a' },
  { bg: '#43615f', title: '#ddefed', author: '#c2dcd9' },
  { bg: '#8c5a3c', title: '#f7e6d8', author: '#ead2bf' },
] as const;

/** Removes Tailwind padding classes (`p-2`, `!px-3`, …) meant for cloth covers. */
function withoutPadding(className: string) {
  return className
    .split(/\s+/)
    .filter((token) => !/^!?p[xytrbl]?-/.test(token))
    .join(' ');
}

function hashSeed(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function BookCover({
  title,
  author,
  thumbnailDataUrl,
  accentSeed,
  className = '',
}: BookCoverProps) {
  if (thumbnailDataUrl) {
    return (
      <img
        src={thumbnailDataUrl}
        alt={`Cover for ${title} by ${author}`}
        // Printed covers sit edge to edge: no mat, border or padding, just the
        // paper shadow. Padding passed in for cloth covers is dropped here.
        className={`book-cover h-28 w-20 object-cover ${withoutPadding(className)}`.trim()}
      />
    );
  }

  const seed = accentSeed ?? `${title}:${author}`;
  const hash = hashSeed(seed);
  const palette = CLOTH_ACCENTS[hash % CLOTH_ACCENTS.length]!;

  return (
    <div
      className={`book-cover flex h-28 w-20 shrink-0 flex-col justify-center gap-1 p-3 ${className}`.trim()}
      style={{ backgroundColor: palette.bg }}
      aria-hidden="true"
    >
      <span
        className="book-cover-title text-center text-[13px] font-semibold uppercase leading-tight tracking-wide"
        style={{ color: palette.title }}
      >
        {title}
      </span>
      <span
        className="book-cover-author text-center text-[11px] uppercase leading-tight tracking-wide"
        style={{ color: palette.author }}
      >
        {author}
      </span>
    </div>
  );
}
