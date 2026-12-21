import BookCover from '@/shared/components/books/BookCover';
import { HeartIcon } from '@/shared/components/icons/DrawnIcons';
import type { BookWithThumbnail } from '@/shared/types';

interface BookThumbnailCardProps {
  book: BookWithThumbnail;
  onClick: () => void;
  /** Marks the cover with a small heart. */
  loved?: boolean;
}

export default function BookThumbnailCard({
  book,
  onClick,
  loved = false,
}: BookThumbnailCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="book-thumb group relative block w-full transform-gpu motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out hover:-translate-y-1 motion-reduce:transform-none motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-contrast"
      aria-label={`Open ${book.title} by ${book.author}${loved ? ', loved' : ''}`}
    >
      <BookCover
        title={book.title}
        author={book.author}
        thumbnailDataUrl={book.thumbnailDataUrl}
        accentSeed={book.id}
        className="!h-auto !w-full aspect-[35/49] !p-2 shadow-sm transition-shadow duration-200 group-hover:shadow-elevated"
      />
      {loved ? (
        <span className="loved-mark" aria-hidden>
          <HeartIcon className="h-3.5 w-3.5" />
        </span>
      ) : null}
    </button>
  );
}
