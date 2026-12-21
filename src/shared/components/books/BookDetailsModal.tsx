import BookCover from '@/shared/components/books/BookCover';
import { usePreferencesStore } from '@/shared/store/preferences';
import type { BookWithThumbnail } from '@/shared/types';
import {
  formatBookCategoryLabel,
  formatBookFormatLabel,
  formatBookRatingLabel,
} from '@/shared/utils/bookPresentation';
import { formatDisplayDate } from '@/shared/utils/date';
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  HeartIcon,
  PlayIcon,
  ReopenIcon,
  TrashIcon,
} from '@/shared/components/icons/DrawnIcons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface BookDetailsModalProps {
  open: boolean;
  book: BookWithThumbnail | null;
  onClose: () => void;
  onEdit: (bookId: string) => void;
  onFinish: (bookId: string) => void;
  onReopen: (bookId: string) => Promise<void>;
  onDelete: (bookId: string) => void;
  onStartReading: (bookId: string) => Promise<void>;
}

export default function BookDetailsModal({
  open,
  book,
  onClose,
  onEdit,
  onFinish,
  onReopen,
  onDelete,
  onStartReading,
}: BookDetailsModalProps) {
  const dateFormat = usePreferencesStore((state) => state.dateFormat);
  const [visible, setVisible] = useState(open);
  const [closing, setClosing] = useState(false);
  const [entering, setEntering] = useState(false);
  const [actionPending, setActionPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const enterRaf = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
      // Prop-driven modal lifecycle intentionally resets its internal animation state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      setClosing(false);
      setEntering(true);
      setActionPending(false);
      setActionError(null);
      enterRaf.current = requestAnimationFrame(() => {
        enterRaf.current = requestAnimationFrame(() => setEntering(false));
      });
      return;
    }

    if (visible) {
      setClosing(true);
      timeoutRef.current = window.setTimeout(() => {
        setVisible(false);
        setClosing(false);
      }, 220);
    }
  }, [open, visible]);

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
    },
    [],
  );

  const beginClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    timeoutRef.current = window.setTimeout(() => {
      onClose();
      setVisible(false);
      setClosing(false);
    }, 220);
  }, [closing, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Esc') beginClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [beginClose, open]);

  if (!visible || !book) return null;

  const isReading = book.isReading;
  const finishedDate = book.dateFinished ?? null;
  const isFinished = Boolean(finishedDate);
  const rating = book.rating ?? null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[95] flex items-center justify-center p-4 transition-colors duration-200 ${closing || entering ? 'bg-transparent' : 'bg-overlay backdrop-blur-sm'}`}
      onClick={beginClose}
    >
      <div
        className={`relative max-h-[90vh] w-full max-w-[21rem] overflow-y-auto rounded-2xl border border-subtle bg-surface-elevated shadow-elevated sm:max-w-[23rem] transition-all duration-200 ${closing || entering ? 'opacity-0 scale-[0.95] translate-y-1' : 'opacity-100 scale-100 translate-y-0'}`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-details-title"
      >
        <div className="p-6">
          <div className="flex justify-end">
            <button
              type="button"
              className="pencil-ring -mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent"
              onClick={beginClose}
              aria-label="Close details"
              title="Close"
            >
              <CloseIcon className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="-mt-4 flex flex-col items-center text-center">
            <BookCover
              title={book.title}
              author={book.author}
              thumbnailDataUrl={book.thumbnailDataUrl}
              accentSeed={book.id}
              className="!h-60 !w-40 shadow-elevated"
            />
            <h2
              id="book-details-title"
              className="font-display mt-6 text-2xl font-semibold leading-tight text-strong"
            >
              {book.title}
            </h2>
            <p className="mt-1 text-[0.95rem] text-muted">{book.author}</p>
            <p className="font-mono-ui mt-3 text-xs text-muted">
              {formatBookFormatLabel(book.format)} · {formatBookCategoryLabel(book.category)}
              {book.publicationYear ? ` · ${book.publicationYear}` : ''}
            </p>
            <p className="font-display mt-4 inline-flex items-center gap-1.5 text-[1.05rem] italic text-strong">
              {isFinished && finishedDate ? (
                <>
                  {rating === 'loved' ? (
                    <HeartIcon className="h-4 w-4 fill-current text-accent" aria-hidden />
                  ) : null}
                  {rating ? `${formatBookRatingLabel(rating)}, ` : ''}finished{' '}
                  {formatDisplayDate(finishedDate, dateFormat)}
                </>
              ) : isReading ? (
                'Reading now'
              ) : (
                'Up next'
              )}
            </p>
          </div>

          {actionError ? <p className="mt-4 text-sm text-danger">{actionError}</p> : null}

          {/* Buttons Below All Columns */}
          <div className="mt-7 flex flex-row-reverse items-center justify-center gap-4">
            {isReading ? (
              <button
                type="button"
                className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent disabled:opacity-50"
                onClick={() => {
                  onFinish(book.id);
                  beginClose();
                }}
                aria-label="Mark as finished"
                title="Finished it"
              >
                <CheckIcon className="h-5 w-5" aria-hidden />
              </button>
            ) : isFinished ? (
              <button
                type="button"
                className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent disabled:opacity-50"
                onClick={async () => {
                  setActionPending(true);
                  setActionError(null);
                  try {
                    await onReopen(book.id);
                    beginClose();
                  } catch {
                    setActionError('Lectum could not reopen this book. Please try again.');
                  } finally {
                    setActionPending(false);
                  }
                }}
                disabled={actionPending}
                aria-label="Reopen"
                title="Reopen"
              >
                <ReopenIcon className="h-[18px] w-[18px]" aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent disabled:opacity-50"
                onClick={async () => {
                  setActionPending(true);
                  setActionError(null);
                  try {
                    await onStartReading(book.id);
                    beginClose();
                  } catch {
                    setActionError('Lectum could not update this book. Please try again.');
                  } finally {
                    setActionPending(false);
                  }
                }}
                disabled={actionPending}
                aria-label="Start"
                title="Start reading"
              >
                <PlayIcon className="h-[18px] w-[18px] translate-x-px" aria-hidden />
              </button>
            )}

            <button
              type="button"
              className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent"
              onClick={() => {
                onEdit(book.id);
                beginClose();
              }}
              aria-label="Edit"
              title="Edit"
            >
              <EditIcon className="h-[18px] w-[18px]" aria-hidden />
            </button>

            <button
              type="button"
              className="pencil-ring pencil-ring--danger grid h-11 w-11 place-items-center rounded-full text-danger transition hover:opacity-75"
              onClick={() => {
                onDelete(book.id);
              }}
              aria-label="Delete"
              title="Delete"
            >
              <TrashIcon className="h-[18px] w-[18px]" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
