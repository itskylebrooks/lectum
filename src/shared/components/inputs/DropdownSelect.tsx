import { CheckIcon, ChevronDownIcon } from '@/shared/components/icons/DrawnIcons';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface DropdownSelectOption<T extends string> {
  value: T;
  label: string;
}

interface DropdownSelectProps<T extends string> {
  /** Accessible name for the control and its list. */
  label: string;
  value: T;
  options: Array<DropdownSelectOption<T>>;
  onChange: (value: T) => void;
  /** Replaces the default text trigger, e.g. with an icon. */
  trigger?: ReactNode;
  triggerClassName?: string;
  align?: 'start' | 'end';
}

/** A word you can click to change it: shown as text with a pencil underline,
 * opening a small paper menu. */
export default function DropdownSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  trigger,
  triggerClassName,
  align = 'start',
}: DropdownSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(() => {
    return options.find((option) => option.value === value) ?? options[0]!;
  }, [options, value]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (rootRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={trigger ? label : `${label}: ${selectedOption.label}`}
        title={trigger ? label : undefined}
        onClick={() => setOpen((current) => !current)}
        className={
          triggerClassName ??
          'pencil-select inline-flex h-10 items-center gap-1 whitespace-nowrap text-[0.95rem] text-strong'
        }
      >
        {trigger ?? (
          <>
            <span>{selectedOption.label}</span>
            <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
          </>
        )}
      </button>

      {open ? (
        <div
          className={`paper-menu fade-in-quick absolute top-full z-30 mt-1 min-w-[11rem] ${align === 'end' ? 'right-0' : 'left-0'}`}
        >
          <div className="max-h-72 overflow-y-auto py-1.5" role="listbox" aria-label={label}>
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={`flex h-10 w-full items-center justify-between gap-4 px-4 text-left text-[0.95rem] transition-colors duration-150 hover:bg-[var(--color-subtle-hover)] ${isSelected ? 'text-accent' : 'text-strong'}`}
                >
                  <span>{option.label}</span>
                  {isSelected ? <CheckIcon className="h-4 w-4 shrink-0" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
