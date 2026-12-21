import type { BookFinishValues, BookRating, BookWithThumbnail } from '@/shared/types';
import { RATING_META, RATING_ORDER } from '@/shared/utils/bookPresentation';
import { todayDateInputValue } from '@/shared/utils/date';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, CloseIcon } from '@/shared/components/icons/DrawnIcons';

interface FinishBookModalProps {
  open: boolean;
  book: BookWithThumbnail | null;
  onClose: () => void;
  onSave: (values: BookFinishValues) => Promise<void>;
}

export default function FinishBookModal({ open, book, onClose, onSave }: FinishBookModalProps) {
  const [dateFinished, setDateFinished] = useState(todayDateInputValue());
  const [rating, setRating] = useState<BookRating>('liked');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedRating = RATING_META[rating];

  useEffect(() => {
    if (!open) return;
    // Prop-driven modal lifecycle intentionally resets its internal form state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDateFinished(book?.dateFinished ?? todayDateInputValue());
    setRating(book?.rating ?? 'liked');
    setSubmitting(false);
    setError(null);
  }, [book, open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSave({ dateFinished, rating });
      onClose();
    } catch {
      setError('Lectum could not save this completion. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open || !book) return null;

  return createPortal(
    <div
      className="backdrop-in fixed inset-0 z-[95] flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="paper-sheet-in w-full max-w-[24rem] rounded-2xl border border-subtle bg-surface-elevated p-6 shadow-elevated"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-book-title"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="finish-book-title" className="section-label !m-0 !text-2xl">
            <span>Finished</span>
          </h2>
          <button
            type="button"
            className="pencil-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <CloseIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
        <p className="font-display mt-3 text-lg italic leading-snug text-strong">{book.title}</p>

        <form className="mt-5 space-y-6" onSubmit={handleSubmit}>
          <label className="block">
            <span className="field-label">On</span>
            <input
              type="date"
              value={dateFinished}
              onChange={(event) => setDateFinished(event.target.value)}
              className="pencil-input"
            />
          </label>

          <div>
            <p id="finish-rating" className="field-label">
              How was it?
            </p>
            <div className="-ml-2.5 mt-1 flex flex-wrap gap-x-0.5" aria-labelledby="finish-rating">
              {RATING_ORDER.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={rating === value}
                  className="pencil-choice h-10 rounded-full px-2.5 text-[0.95rem]"
                  onClick={() => setRating(value)}
                >
                  {RATING_META[value].label}
                </button>
              ))}
            </div>
            <p className="font-display mt-2 min-h-[3rem] text-[0.95rem] italic text-muted">
              {selectedRating.description}
            </p>
          </div>

          {error ? <p className="text-sm text-danger">{error}</p> : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="grid h-11 w-11 place-items-center rounded-full bg-accent text-inverse transition hover-accent-fade disabled:opacity-60"
              aria-label="Mark as finished"
              title="Mark as finished"
            >
              <CheckIcon className="h-5 w-5" />
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
