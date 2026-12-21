import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, CloseIcon, TrashIcon } from '@/shared/components/icons/DrawnIcons';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  // Allow alternate confirm button color variants (e.g. success/green)
  confirmVariant?: 'accent' | 'success';
}

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  confirmVariant = 'accent',
}: ConfirmModalProps) {
  const [visible, setVisible] = useState(open);
  const [closing, setClosing] = useState(false);
  const [entering, setEntering] = useState(false);
  const [displayTitle, setDisplayTitle] = useState(title);
  const [displayMessage, setDisplayMessage] = useState<ReactNode>(message);
  const [displayConfirmLabel, setDisplayConfirmLabel] = useState(confirmLabel);
  const [displayCancelLabel, setDisplayCancelLabel] = useState(cancelLabel);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeTimer = useRef<number | null>(null);
  const enterRaf = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      if (closeTimer.current) {
        clearTimeout(closeTimer.current);
        closeTimer.current = null;
      }
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      setClosing(false);
      setEntering(true);
      setDisplayTitle(title);
      setDisplayMessage(message);
      setDisplayConfirmLabel(confirmLabel);
      setDisplayCancelLabel(cancelLabel);
      setSubmitting(false);
      setError(null);
      enterRaf.current = requestAnimationFrame(() => {
        enterRaf.current = requestAnimationFrame(() => setEntering(false));
      });
    } else if (visible) {
      setClosing(true);
      closeTimer.current = window.setTimeout(() => {
        setVisible(false);
        setClosing(false);
      }, 220);
    }
  }, [cancelLabel, confirmLabel, message, open, title, visible]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (enterRaf.current) cancelAnimationFrame(enterRaf.current);
    },
    [],
  );

  // Prevent background scrolling while visible
  useEffect(() => {
    if (!visible) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [visible]);

  if (!visible) return null;
  return createPortal(
    <div
      className={`fixed inset-0 z-[110] flex flex-col items-center p-5 transition-colors duration-200 ${closing || entering ? 'bg-transparent' : 'bg-overlay backdrop-blur-sm'}`}
      onClick={() => {
        if (!closing) onClose();
      }}
    >
      <div className="flex-[4] min-h-[40px] pointer-events-none" />
      <div
        className={`relative w-full max-w-sm rounded-2xl border border-subtle p-6 shadow-elevated transition-all duration-200 ${closing || entering ? 'opacity-0 scale-[0.95] translate-y-1' : 'opacity-100 scale-100 translate-y-0'} bg-surface-elevated`}
        onClick={(e) => {
          e.stopPropagation();
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
      >
        <h2
          id="confirm-title"
          className="font-display text-xl font-semibold leading-snug text-strong"
        >
          {displayTitle}
        </h2>
        {displayMessage ? (
          <div className="mt-2 text-[0.95rem] leading-relaxed text-muted">{displayMessage}</div>
        ) : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            className="pencil-ring grid h-11 w-11 place-items-center rounded-full text-strong transition hover:text-accent"
            onClick={() => {
              if (!closing && !submitting) onClose();
            }}
            disabled={submitting}
            aria-label={displayCancelLabel}
            title={displayCancelLabel}
          >
            <CloseIcon className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            className={`grid h-11 w-11 place-items-center rounded-full text-inverse transition hover:opacity-85 disabled:opacity-60 ${destructive ? 'bg-danger' : confirmVariant === 'success' ? 'bg-success' : 'bg-accent'}`}
            onClick={async () => {
              if (closing || submitting) return;
              setSubmitting(true);
              setError(null);
              try {
                await onConfirm();
              } catch {
                setError('Lectum could not complete this action. Please try again.');
              } finally {
                setSubmitting(false);
              }
            }}
            disabled={submitting}
            aria-label={displayConfirmLabel}
            title={displayConfirmLabel}
          >
            {destructive ? (
              <TrashIcon className="h-[18px] w-[18px]" />
            ) : (
              <CheckIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
      <div className="flex-[6] pointer-events-none" />
    </div>,
    document.body,
  );
}
