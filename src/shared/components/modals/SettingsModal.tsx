import ConfirmModal from '@/shared/components/modals/ConfirmModal';
import { STORAGE_KEYS } from '@/shared/constants/storageKeys';
import { usePWA } from '@/shared/hooks/usePWA';
import { useBookStore } from '@/shared/store/books';
import { useBookUiStore } from '@/shared/store/bookUi';
import { usePreferencesStore } from '@/shared/store/preferences';
import { DEFAULT_PALETTE, PALETTES, usePaletteStore } from '@/shared/store/palette';
import useThemeStore from '@/shared/store/theme';
import {
  buildExportPayload,
  MAX_IMPORT_BYTES,
  parseImportPayload,
} from '@/shared/utils/dataTransfer';
import {
  CloseIcon,
  DownloadIcon,
  EraserIcon,
  ExternalLinkIcon,
  GithubIcon,
  MonitorIcon,
  MoonIcon,
  ShareIcon,
  SunIcon,
  UploadIcon,
  CheckIcon,
} from '@/shared/components/icons/DrawnIcons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const APP_VERSION = __APP_VERSION__;

export default function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [visible, setVisible] = useState(open);
  const [closing, setClosing] = useState(false);
  const [entering, setEntering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [installHelpSafariOpen, setInstallHelpSafariOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusTitle, setStatusTitle] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const enterRaf = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const books = useBookStore((state) => state.books);
  const importBooks = useBookStore((state) => state.importBooks);
  const dateFormat = usePreferencesStore((state) => state.dateFormat);
  const setDateFormat = usePreferencesStore((state) => state.setDateFormat);
  const mode = useThemeStore((state) => state.mode);
  const setMode = useThemeStore((state) => state.setMode);
  const theme = useThemeStore((state) => state.theme);
  const palette = usePaletteStore((state) => state.palette);
  const setPalette = usePaletteStore((state) => state.setPalette);
  const isSystemTheme = mode === 'system';
  const { isInstalled, canInstall, install } = usePWA();

  function showStatus(title: string, message: string) {
    setStatusTitle(title);
    setStatusMessage(message);
    setStatusOpen(true);
  }

  function isMacSafari() {
    try {
      const ua = navigator.userAgent || '';
      const isMac = /Macintosh|Mac OS X/.test(navigator.platform) || /Macintosh/.test(ua);
      const isSafari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua);
      return isMac && isSafari;
    } catch {
      return false;
    }
  }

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

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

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

  async function handleShare() {
    const shareUrl = 'https://lectum.brooks.tools/';
    try {
      const shareData: ShareData = {
        title: 'Lectum',
        text: 'Check out Lectum — a minimalist reading tracker',
        url: shareUrl,
      };
      const navWithShare = navigator as Navigator & {
        share?: (data: ShareData) => Promise<void>;
      };
      if (typeof navWithShare.share === 'function') {
        await navWithShare.share(shareData);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showStatus('Share', 'Link copied.');
        return;
      }
      window.prompt('Copy this link', shareUrl);
    } catch {
      showStatus('Share', 'Share unavailable.');
    }
  }

  async function handleExport() {
    try {
      setExporting(true);
      const payload = buildExportPayload({
        books,
        settings: {
          themeMode: mode,
          dateFormat,
        },
      });
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const now = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `lectum-export-${now}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showStatus('Export complete', 'Your Lectum data was exported successfully.');
    } catch {
      showStatus('Export failed', 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  async function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      showStatus('Import failed', 'That backup is too large to import. The maximum size is 50 MB.');
      event.target.value = '';
      return;
    }

    setImporting(true);
    try {
      const text = await file.text();
      const parsed = parseImportPayload(text);
      if (!parsed.ok) {
        showStatus(
          'Import failed',
          parsed.reason === 'not_lectum'
            ? 'That file is not a Lectum export.'
            : parsed.reason === 'unsupported_version'
              ? 'This export was created by an unsupported Lectum version.'
              : 'Import failed. Check the file and try again.',
        );
        return;
      }

      await importBooks(parsed.payload.books);
      setMode(parsed.payload.settings.themeMode);
      setDateFormat(parsed.payload.settings.dateFormat);
      showStatus(
        'Import complete',
        `Imported ${parsed.payload.books.length} ${parsed.payload.books.length === 1 ? 'book' : 'books'}.`,
      );
    } catch {
      showStatus('Import failed', 'Import failed. Check the file and try again.');
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  }

  function triggerFilePick() {
    fileRef.current?.click();
  }

  async function handleEraseData() {
    try {
      await useBookStore.getState().resetToStarterBooks();
      useBookUiStore.getState().reset();
      usePreferencesStore.getState().setDateFormat('DMY');
      useThemeStore.getState().setMode('system');
      usePaletteStore.getState().setPalette(DEFAULT_PALETTE);
      localStorage.removeItem(STORAGE_KEYS.PREFERENCES);
      localStorage.removeItem(STORAGE_KEYS.THEME_STORE);
      localStorage.removeItem(STORAGE_KEYS.THEME_MODE);
      localStorage.removeItem(STORAGE_KEYS.THEME_LAST_RESOLVED);
      setConfirmClearOpen(false);
      beginClose();
    } catch (error) {
      console.error('Failed to erase Lectum data', error);
      showStatus('Erase failed', 'Failed to erase data. Please try again.');
      setConfirmClearOpen(false);
    }
  }

  if (!visible) return null;

  const themeOptions = [
    { value: 'system', label: 'Match system', Icon: MonitorIcon },
    { value: 'light', label: 'Light', Icon: SunIcon },
    { value: 'dark', label: 'Dark', Icon: MoonIcon },
  ] as const;
  const iconButton =
    'pencil-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent disabled:cursor-not-allowed disabled:opacity-50';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className={`fixed inset-0 z-[80] flex flex-col items-center p-5 transition-colors duration-200 ${closing || entering ? 'bg-transparent' : 'bg-overlay backdrop-blur-sm'}`}
      onClick={beginClose}
    >
      <div className="flex-[4] min-h-[40px] pointer-events-none" />
      <div
        className={`relative w-full max-w-sm overflow-y-auto rounded-2xl border border-subtle bg-surface-elevated px-6 pt-5 shadow-elevated paper-sheet ${closing || entering ? 'paper-sheet--away' : ''}`}
        style={{
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 'max(env(safe-area-inset-bottom), 16px)',
          maxHeight: 'min(720px, 90vh)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="settings-title" className="section-label !m-0 !text-2xl">
            <span>Settings</span>
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                void handleShare();
              }}
              className={iconButton}
              aria-label="Share Lectum"
              title="Share Lectum"
            >
              <ShareIcon className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={beginClose}
              className={iconButton}
              aria-label="Close settings"
              title="Close"
            >
              <CloseIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        <div className="mt-4">
          <div className="settings-row">
            <span id="settings-theme" className="settings-row-label">
              Theme
            </span>
            <div
              className="flex items-center gap-1"
              role="radiogroup"
              aria-labelledby="settings-theme"
            >
              {themeOptions.map(({ value, label, Icon }) => {
                const selected =
                  value === 'system' ? isSystemTheme : !isSystemTheme && mode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={label}
                    title={label}
                    onClick={() => setMode(value)}
                    className="pencil-choice grid h-11 w-11 place-items-center rounded-full"
                  >
                    <Icon className="h-[19px] w-[19px]" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row">
            <span id="settings-palette" className="settings-row-label">
              Palette
            </span>
            <div
              className="grid shrink-0 grid-cols-6 max-[359px]:grid-cols-3"
              role="radiogroup"
              aria-labelledby="settings-palette"
            >
              {PALETTES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={palette === option.id}
                  aria-label={option.name}
                  title={option.name}
                  onClick={() => setPalette(option.id)}
                  className="pencil-choice grid h-9 w-9 shrink-0 place-items-center rounded-full"
                >
                  <span
                    className="palette-swatch"
                    style={{
                      backgroundColor: option.ink[theme === 'dark' ? 1 : 0],
                    }}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <span id="settings-date" className="settings-row-label">
              Dates
            </span>
            <div
              className="flex items-center gap-1"
              role="radiogroup"
              aria-labelledby="settings-date"
            >
              {(
                [
                  { value: 'DMY', label: 'DD/MM' },
                  { value: 'MDY', label: 'MM/DD' },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={dateFormat === option.value}
                  onClick={() => setDateFormat(option.value)}
                  className="pencil-choice font-mono-ui h-11 rounded-full px-3 text-sm"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">Your books</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={triggerFilePick}
                disabled={importing || exporting}
                className={iconButton}
                aria-label="Import books from a file"
                title="Import from a file"
              >
                <DownloadIcon className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleExport();
                }}
                disabled={exporting}
                className={iconButton}
                aria-label="Export books to a file"
                title="Export to a file"
              >
                <UploadIcon className="h-[18px] w-[18px]" />
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleFileChosen}
              className="hidden"
            />
          </div>

          <div className="settings-row">
            <span className="settings-row-label">
              {isInstalled ? 'Installed as an app' : 'Install as an app'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (isInstalled) return;
                if (canInstall) {
                  void install();
                } else if (isMacSafari()) {
                  setInstallHelpSafariOpen(true);
                } else {
                  setInstallHelpOpen(true);
                }
              }}
              disabled={isInstalled}
              className={iconButton}
              aria-label={isInstalled ? 'Lectum is installed' : 'Install Lectum'}
              title={isInstalled ? 'Installed' : 'Install Lectum'}
            >
              {isInstalled ? (
                <CheckIcon className="h-[18px] w-[18px]" />
              ) : (
                <DownloadIcon className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">Erase everything</span>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className={`${iconButton} pencil-ring--danger !text-danger`}
              aria-label="Erase all local data"
              title="Erase all local data"
            >
              <EraserIcon className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>

        <footer className="mt-5 flex items-center justify-between gap-3 text-xs text-muted">
          <a
            href="https://github.com/itskylebrooks/lectum"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Lectum on GitHub"
            title="Source on GitHub"
            className="grid h-10 w-10 place-items-center transition hover:text-strong"
          >
            <GithubIcon className="h-[18px] w-[18px]" />
          </a>
          <div className="text-center">
            <div className="font-display text-sm text-strong">
              Lectum <span className="font-mono-ui text-xs text-muted">{APP_VERSION}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-3 whitespace-nowrap">
              <a
                href="https://kylebrooks.me/imprint"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-2 hover:text-strong"
              >
                Imprint
              </a>
              <a
                href="https://kylebrooks.me/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-2 hover:text-strong"
              >
                Privacy
              </a>
              <a
                href="https://kylebrooks.me/license"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-2 hover:text-strong"
              >
                License
              </a>
            </div>
          </div>
          <a
            href="https://kylebrooks.me"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Kyle Brooks's website"
            title="kylebrooks.me"
            className="grid h-10 w-10 place-items-center transition hover:text-strong"
          >
            <ExternalLinkIcon className="h-[18px] w-[18px]" />
          </a>
        </footer>
      </div>
      <ConfirmModal
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          void handleEraseData();
        }}
        title="Erase all local data?"
        message="This will remove all Lectum books and local settings stored in this browser. This cannot be undone."
        confirmLabel="Erase"
        destructive
      />
      <ConfirmModal
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        onConfirm={() => setStatusOpen(false)}
        title={statusTitle || 'Status'}
        message={statusMessage ?? undefined}
        confirmLabel="OK"
        cancelLabel="Close"
      />
      <ConfirmModal
        open={installHelpSafariOpen}
        onClose={() => setInstallHelpSafariOpen(false)}
        onConfirm={() => setInstallHelpSafariOpen(false)}
        title="Install Lectum — Safari"
        message={
          <div className="text-sm text-strong">
            <p>
              To add Lectum to your Dock: click the <strong>Share</strong> button in Safari and
              choose <strong>Add to Dock</strong>.
            </p>
          </div>
        }
        confirmLabel="OK"
        cancelLabel="Close"
      />
      <ConfirmModal
        open={installHelpOpen}
        onClose={() => setInstallHelpOpen(false)}
        onConfirm={() => setInstallHelpOpen(false)}
        title="Install Lectum"
        message={
          <div className="text-sm text-strong">
            <p>
              Install is not available here. Try switching to a supported browser such as Chrome,
              Edge, or Safari, or exit incognito/private mode.
            </p>
          </div>
        }
        confirmLabel="OK"
        cancelLabel="Close"
      />
      <div className="flex-[6] pointer-events-none" />
    </div>,
    document.body,
  );
}
