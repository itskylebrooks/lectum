import ImageCropModal from '@/shared/components/books/ImageCropModal';
import type {
  BookCategory,
  BookEditorValues,
  BookFormat,
  BookFormStatus,
  BookWithThumbnail,
} from '@/shared/types';
import { formatBookCategoryLabel, formatBookFormatLabel } from '@/shared/utils/bookPresentation';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ImageIcon,
  TrashIcon,
  UploadIcon,
} from '@/shared/components/icons/DrawnIcons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface BookEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  book: BookWithThumbnail | null;
  initialStatus: BookFormStatus;
  onClose: () => void;
  onSave: (values: BookEditorValues) => Promise<void>;
}

const formats: BookFormat[] = ['print', 'digital', 'audiobook'];
const categories: BookCategory[] = ['fiction', 'non-fiction'];
const MAX_THUMBNAIL_SOURCE_BYTES = 15 * 1024 * 1024;

type LayerPhase = 'enter' | 'exit' | 'idle';
type LayerDir = 'forward' | 'back';
interface StepLayer {
  key: number;
  idx: number;
  phase: LayerPhase;
  dir: LayerDir;
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read image'));
    reader.readAsDataURL(file);
  });
}

export default function BookEditorModal({
  open,
  mode,
  book,
  initialStatus,
  onClose,
  onSave,
}: BookEditorModalProps) {
  const totalSteps = 4;
  const [visible, setVisible] = useState(open);
  const [closing, setClosing] = useState(false);
  const [entering, setEntering] = useState(false);
  const [step, setStep] = useState(1);
  const [renderedSteps, setRenderedSteps] = useState<StepLayer[]>([
    { key: 0, idx: 1, phase: 'idle', dir: 'forward' },
  ]);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [publicationYear, setPublicationYear] = useState(String(new Date().getFullYear()));
  const [format, setFormat] = useState<BookFormat>('print');
  const [category, setCategory] = useState<BookCategory>('fiction');
  const [status, setStatus] = useState<BookFormStatus>('next');
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [cropMimeType, setCropMimeType] = useState('image/jpeg');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const enterRaf = useRef<number | null>(null);
  const stepAnimTimer = useRef<number | null>(null);
  const stepKeyRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const observer = useRef<ResizeObserver | null>(null);

  const measureRef = useCallback((el: HTMLDivElement | null) => {
    if (observer.current) observer.current.disconnect();
    if (el) {
      observer.current = new ResizeObserver((entries) => {
        if (entries[0]) setHeight(entries[0].contentRect.height);
      });
      observer.current.observe(el);
    }
  }, []);

  useEffect(() => {
    if (open) {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
      // Prop-driven modal lifecycle intentionally resets its internal form and animation state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      setClosing(false);
      setEntering(true);
      setStep(1);
      stepKeyRef.current++;
      setRenderedSteps([{ key: stepKeyRef.current, idx: 1, phase: 'idle', dir: 'forward' }]);
      setTitle(book?.title ?? '');
      setAuthor(book?.author ?? '');
      setPublicationYear(String(book?.publicationYear ?? new Date().getFullYear()));
      setFormat(book?.format ?? 'print');
      setCategory(book?.category ?? 'fiction');
      setStatus(book?.isReading ? 'reading' : initialStatus);
      setThumbnailDataUrl(book?.thumbnailDataUrl ?? null);
      setCropSource(null);
      setCropMimeType('image/jpeg');
      setSubmitting(false);
      setError(null);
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
  }, [book, initialStatus, open, visible]);

  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
      if (stepAnimTimer.current) window.clearTimeout(stepAnimTimer.current);
      if (observer.current) observer.current.disconnect();
    },
    [],
  );

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const titleText = mode === 'create' ? 'New book' : 'Edit book';
  const isFinishedBook = Boolean(book?.dateFinished);

  async function handleThumbnailChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_THUMBNAIL_SOURCE_BYTES) {
      setError('Choose an image smaller than 15 MB.');
      event.target.value = '';
      return;
    }

    try {
      const result = await fileToDataUrl(file);
      setCropSource(result);
      setCropMimeType(file.type || 'image/jpeg');
    } catch {
      setError('Lectum could not read that image. Please choose another one.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (step < totalSteps) {
      setError(null);
      queueStep(Math.min(totalSteps, step + 1));
      return;
    }

    setError(null);

    const year = Number(publicationYear);
    if (!title.trim() || !author.trim()) {
      setError('Title and author are required.');
      return;
    }
    if (!Number.isInteger(year) || year < 0 || year > new Date().getFullYear() + 2) {
      setError('Enter a valid publication year.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title,
        author,
        publicationYear: year,
        format,
        category,
        isReading: status === 'reading',
        thumbnailDataUrl,
      });
      onClose();
    } catch {
      setError('Lectum could not save this book. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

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
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Esc') beginClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [beginClose, visible]);

  if (!visible) return null;

  const queueStep = (next: number) => {
    if (next === step) return;
    const dir: LayerDir = next > step ? 'forward' : 'back';
    setStep(next);
    setRenderedSteps((prev) => prev.map((layer) => ({ ...layer, phase: 'exit', dir })));
    if (stepAnimTimer.current) window.clearTimeout(stepAnimTimer.current);
    const EXIT_MS = 200;
    stepAnimTimer.current = window.setTimeout(() => {
      stepKeyRef.current++;
      setRenderedSteps([{ key: stepKeyRef.current, idx: next, phase: 'enter', dir }]);
      stepAnimTimer.current = window.setTimeout(() => {
        setRenderedSteps((curr) => curr.filter((layer) => layer.phase === 'enter'));
      }, 260);
    }, EXIT_MS);
  };

  return createPortal(
    <>
      <div
        className={`fixed inset-0 z-[90] flex items-center justify-center p-4 transition-colors duration-200 ${closing || entering ? 'bg-transparent' : 'bg-overlay backdrop-blur-sm'}`}
        onClick={beginClose}
      >
        <div
          className={`max-h-[92vh] w-full max-w-[28rem] overflow-y-auto rounded-2xl border border-subtle bg-surface-elevated p-6 shadow-elevated transition-all duration-200 sm:p-6 ${closing || entering ? 'opacity-0 scale-[0.95] -translate-y-1' : 'opacity-100 scale-100 translate-y-0'}`}
          onClick={(event) => event.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-editor-title"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="book-editor-title" className="section-label !m-0 !text-2xl">
              <span>{titleText}</span>
            </h2>
            <button
              type="button"
              className="pencil-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent"
              onClick={beginClose}
              aria-label="Close book editor"
              title="Close"
            >
              <CloseIcon className="h-[18px] w-[18px]" />
            </button>
          </div>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <div
              className="relative overflow-hidden"
              style={{
                minHeight: 170,
                height: typeof height === 'number' ? `${height}px` : undefined,
                transition: 'height 200ms ease',
              }}
            >
              {renderedSteps.map((layer) => {
                let stateClass = '';
                if (layer.phase === 'enter') {
                  stateClass =
                    layer.dir === 'forward' ? 'guide-step-enter-forward' : 'guide-step-enter-back';
                } else if (layer.phase === 'exit') {
                  stateClass =
                    layer.dir === 'forward' ? 'guide-step-exit-forward' : 'guide-step-exit-back';
                }
                const isCurrent = layer.idx === step;
                return (
                  <div
                    key={layer.key}
                    className={`guide-step-layer ${stateClass}`}
                    style={{ bottom: 'auto' }}
                    ref={isCurrent ? measureRef : undefined}
                  >
                    {layer.idx === 1 ? (
                      <div className="grid gap-3">
                        <label className="space-y-1">
                          <span className="field-label">Title</span>
                          <input
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            className="pencil-input"
                            placeholder="Metro 2033"
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="field-label">Author</span>
                          <input
                            value={author}
                            onChange={(event) => setAuthor(event.target.value)}
                            className="pencil-input"
                            placeholder="Dmitry Glukhovsky"
                          />
                        </label>
                      </div>
                    ) : null}

                    {layer.idx === 2 ? (
                      <div className="grid gap-3">
                        <label className="space-y-1">
                          <span className="field-label">Publication year</span>
                          <input
                            value={publicationYear}
                            onChange={(event) => setPublicationYear(event.target.value)}
                            inputMode="numeric"
                            className="pencil-input"
                            placeholder="1969"
                          />
                        </label>

                        <label className="space-y-1">
                          <span className="field-label">Category</span>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {categories.map((value) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => setCategory(value)}
                                aria-pressed={category === value}
                                className="pencil-choice h-10 rounded-full px-3 text-[0.95rem]"
                              >
                                {formatBookCategoryLabel(value)}
                              </button>
                            ))}
                          </div>
                        </label>
                      </div>
                    ) : null}

                    {layer.idx === 3 ? (
                      <div className="grid gap-3">
                        {!isFinishedBook ? (
                          <div className="space-y-1">
                            <p className="field-label">Status</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => setStatus('reading')}
                                aria-pressed={status === 'reading'}
                                className="pencil-choice h-10 rounded-full px-3 text-[0.95rem]"
                              >
                                Reading now
                              </button>
                              <button
                                type="button"
                                onClick={() => setStatus('next')}
                                aria-pressed={status === 'next'}
                                className="pencil-choice h-10 rounded-full px-3 text-[0.95rem]"
                              >
                                Up next
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <p className="field-label">Status</p>
                            <p className="pt-1 text-[0.95rem] text-muted">
                              Finished. Reopen it from the book to change this.
                            </p>
                          </div>
                        )}

                        <label className="space-y-1">
                          <span className="field-label">Format</span>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {formats.map((value) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => setFormat(value)}
                                aria-pressed={format === value}
                                className="pencil-choice h-10 rounded-full px-3 text-[0.95rem]"
                              >
                                {formatBookFormatLabel(value)}
                              </button>
                            ))}
                          </div>
                        </label>
                      </div>
                    ) : null}

                    {layer.idx === 4 ? (
                      <div className="space-y-2">
                        <span className="field-label">Cover</span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleThumbnailChange}
                        />
                        <div className="flex items-center gap-4 pt-1">
                          {thumbnailDataUrl ? (
                            <img
                              src={thumbnailDataUrl}
                              alt="Chosen cover"
                              className="book-cover h-[4.5rem] w-12 border border-subtle object-cover"
                            />
                          ) : (
                            <span className="grid h-[4.5rem] w-12 place-items-center border border-dashed border-[var(--color-border-strong)] text-muted">
                              <ImageIcon className="h-4 w-4" />
                            </span>
                          )}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent"
                              onClick={() => fileInputRef.current?.click()}
                              aria-label={
                                thumbnailDataUrl ? 'Replace cover image' : 'Choose cover image'
                              }
                              title={thumbnailDataUrl ? 'Replace image' : 'Choose an image'}
                            >
                              <UploadIcon className="h-[18px] w-[18px]" />
                            </button>
                            {thumbnailDataUrl ? (
                              <button
                                type="button"
                                className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent"
                                onClick={() => {
                                  setCropSource(thumbnailDataUrl);
                                  setCropMimeType('image/jpeg');
                                }}
                                aria-label="Adjust cover image"
                                title="Adjust"
                              >
                                <ImageIcon className="h-[18px] w-[18px]" />
                              </button>
                            ) : null}
                            {thumbnailDataUrl ? (
                              <button
                                type="button"
                                className="pencil-ring pencil-ring--danger grid h-11 w-11 place-items-center rounded-full text-danger transition hover:opacity-80"
                                onClick={() => setThumbnailDataUrl(null)}
                                aria-label="Remove cover image"
                                title="Remove image"
                              >
                                <TrashIcon className="h-[18px] w-[18px]" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {error ? <p className="text-sm text-danger">{error}</p> : null}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  queueStep(Math.max(1, step - 1));
                }}
                className={`pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent ${step > 1 ? '' : 'invisible'}`}
                aria-label="Previous step"
                title="Back"
                aria-hidden={step <= 1}
                disabled={step <= 1}
                tabIndex={step > 1 ? 0 : -1}
              >
                <ChevronLeftIcon className="h-[18px] w-[18px]" />
              </button>
              <div
                className="flex flex-1 items-center justify-center gap-1.5"
                aria-label={`Step ${step} of ${totalSteps}`}
              >
                {Array.from({ length: totalSteps }).map((_, index) => (
                  <span
                    key={index}
                    className={`h-1.5 rounded-full transition-all duration-200 ${index + 1 === step ? 'w-4 bg-accent' : 'w-1.5 bg-[var(--color-border-strong)]'}`}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className={`grid h-11 w-11 place-items-center rounded-full transition disabled:opacity-60 ${step === totalSteps ? 'bg-accent text-inverse hover-accent-fade' : 'pencil-ring text-accent hover:opacity-80'}`}
                aria-label={
                  step === totalSteps
                    ? mode === 'create'
                      ? 'Add book'
                      : 'Save changes'
                    : 'Next step'
                }
                title={step === totalSteps ? (mode === 'create' ? 'Add book' : 'Save') : 'Next'}
              >
                {step === totalSteps ? (
                  <CheckIcon className="h-5 w-5" />
                ) : (
                  <ChevronRightIcon className="h-[18px] w-[18px]" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
      <ImageCropModal
        open={Boolean(cropSource)}
        source={cropSource}
        mimeType={cropMimeType}
        onClose={() => setCropSource(null)}
        onConfirm={(dataUrl) => {
          setThumbnailDataUrl(dataUrl);
          setCropSource(null);
        }}
      />
    </>,
    document.body,
  );
}
