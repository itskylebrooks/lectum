import BookCover from '@/shared/components/books/BookCover';
import BookDetailsModal from '@/shared/components/books/BookDetailsModal';
import { CheckIcon, PlayIcon } from '@/shared/components/icons/DrawnIcons';
import { useBookUiStore } from '@/shared/store/bookUi';
import { useBookStore } from '@/shared/store/books';
import type { BookWithThumbnail } from '@/shared/types';
import { selectNextBooks, selectReadingBooks } from '@/shared/utils/stats';
import { useState } from 'react';

const FORMAT_LABEL = { print: 'Print', digital: 'Digital', audiobook: 'Audiobook' } as const;

export default function Home() {
  const books = useBookStore((state) => state.books);
  const openEdit = useBookUiStore((state) => state.openEdit);
  const openFinish = useBookUiStore((state) => state.openFinish);
  const startBook = useBookStore((state) => state.startBook);
  const reopenBook = useBookStore((state) => state.reopenBook);
  const openDelete = useBookUiStore((state) => state.openDelete);
  const justFinished = useBookUiStore((state) => state.justFinished);

  const [selectedBook, setSelectedBook] = useState<string | null>(null);

  const readingBooks = selectReadingBooks(books);
  // A book just finished stays for a moment, struck through in pencil, then leaves.
  const leaving =
    justFinished && !readingBooks.some((book) => book.id === justFinished.book.id)
      ? justFinished
      : null;
  const readingRows: Array<{ book: BookWithThumbnail; finishing: boolean }> = readingBooks.map(
    (book) => ({ book, finishing: false }),
  );
  if (leaving) {
    readingRows.splice(Math.min(leaving.index, readingRows.length), 0, {
      book: leaving.book,
      finishing: true,
    });
  }
  const nextBooks = selectNextBooks(books);
  const selectedBookData = books.find((b) => b.id === selectedBook) ?? null;

  return (
    <div className="home-layout mt-6 space-y-10">
      <section aria-labelledby="home-reading">
        <h2 id="home-reading" className="section-label">
          <span>Reading now</span>
        </h2>

        {readingRows.length === 0 ? (
          <p className="empty-note">
            Nothing open right now. Start something from Up next, or add a book with the plus.
          </p>
        ) : (
          <ul className="mx-auto mt-5 max-w-[46rem] space-y-6">
            {readingRows.map(({ book, finishing }) => (
              <ReadingRow
                key={book.id}
                book={book}
                finishing={finishing}
                onOpen={() => setSelectedBook(book.id)}
                onFinish={() => openFinish(book.id)}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="home-next">
        <h2 id="home-next" className="section-label">
          <span>Up next</span>
        </h2>

        {nextBooks.length === 0 ? (
          <p className="empty-note">Nothing waiting. Books you add go here until you start them.</p>
        ) : (
          <ol className="mx-auto mt-3 max-w-[46rem]">
            {nextBooks.map((book, index) => (
              <li key={book.id} className="next-row">
                <button
                  type="button"
                  onClick={() => setSelectedBook(book.id)}
                  className="flex min-w-0 flex-1 items-center gap-4 py-2.5 text-left"
                  aria-label={`Open ${book.title} by ${book.author}`}
                >
                  <span className="font-mono-ui w-6 shrink-0 text-xs text-accent">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <BookCover
                    title={book.title}
                    author={book.author}
                    thumbnailDataUrl={book.thumbnailDataUrl}
                    accentSeed={book.id}
                    className="!h-[3.75rem] !w-10 !p-0 [&>span]:hidden"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-display block truncate text-lg leading-snug text-strong">
                      {book.title}
                    </span>
                    <span className="block truncate text-sm text-muted">{book.author}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => startBook(book.id)}
                  className="pencil-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent"
                  aria-label={`Start reading ${book.title}`}
                  title="Start reading"
                >
                  <PlayIcon className="h-4 w-4 translate-x-px" />
                </button>
              </li>
            ))}
          </ol>
        )}
      </section>

      <BookDetailsModal
        open={selectedBook !== null}
        book={selectedBookData}
        onClose={() => setSelectedBook(null)}
        onEdit={openEdit}
        onFinish={openFinish}
        onReopen={reopenBook}
        onDelete={openDelete}
        onStartReading={startBook}
      />
    </div>
  );
}

function ReadingRow({
  book,
  finishing = false,
  onOpen,
  onFinish,
}: {
  book: BookWithThumbnail;
  finishing?: boolean;
  onOpen: () => void;
  onFinish: () => void;
}) {
  return (
    <li
      className={`flex items-center gap-5 ${finishing ? 'reading-row--finished' : ''}`}
      aria-hidden={finishing || undefined}
    >
      <button
        type="button"
        onClick={onOpen}
        className="shrink-0 transition-transform duration-200 hover:-translate-y-0.5"
        aria-label={`Open ${book.title} by ${book.author}`}
      >
        <BookCover
          title={book.title}
          author={book.author}
          thumbnailDataUrl={book.thumbnailDataUrl}
          accentSeed={book.id}
          className="!h-36 !w-24 lg:!h-44 lg:!w-[7.25rem]"
        />
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onOpen} className="block max-w-full text-left">
          <span className="font-display block text-2xl font-semibold leading-tight text-strong lg:text-[1.75rem]">
            <span className="pencil-strike">{book.title}</span>
          </span>
          <span className="mt-1 block text-sm text-muted">
            {book.author}
            {book.publicationYear ? `, ${book.publicationYear}` : ''}
          </span>
        </button>
        <div className="mt-4 flex items-center gap-3">
          <span className="font-mono-ui text-xs text-muted">
            {FORMAT_LABEL[book.format]} · {book.category === 'fiction' ? 'Fiction' : 'Non-fiction'}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="pencil-ring ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-full text-accent transition hover:opacity-80"
            aria-label={`Finish ${book.title}`}
            title="Finished it"
          >
            <CheckIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </li>
  );
}
