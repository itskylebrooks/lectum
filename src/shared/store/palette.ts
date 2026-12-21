import { STORAGE_KEYS } from '@/shared/constants/storageKeys';
import { safeGetItem, safeSetItem } from '@/shared/utils/storage';
import { create } from 'zustand';

/** Paper, ink and accent sets. Colors for the app live in palettes.css; these
 * are only what Settings needs to draw a swatch and the browser bar color. */
export const PALETTES = [
  { id: 'oxblood', name: 'Oxblood', ink: ['#8C2F2B', '#E08A7E'], paper: ['#F3EEE4', '#1B1714'] },
  { id: 'ink', name: 'Ink blue', ink: ['#2E4C7F', '#93AEDB'], paper: ['#EDEFEA', '#151A21'] },
  { id: 'green', name: 'Bottle green', ink: ['#2F5E4B', '#8DC2A6'], paper: ['#ECEDE3', '#131915'] },
  { id: 'sepia', name: 'Sepia', ink: ['#8A5218', '#E2AB6C'], paper: ['#F2E8D4', '#1C1610'] },
  { id: 'plum', name: 'Plum', ink: ['#6B3A5E', '#CB9CC0'], paper: ['#F1EBEB', '#1A1519'] },
  { id: 'graphite', name: 'Graphite', ink: ['#3A3530', '#DCD2C4'], paper: ['#F0EFEB', '#171716'] },
] as const;

export type PaletteId = (typeof PALETTES)[number]['id'];
export const DEFAULT_PALETTE: PaletteId = 'oxblood';

function isPaletteId(value: unknown): value is PaletteId {
  return PALETTES.some((palette) => palette.id === value);
}

/** Sets the palette on <html> (oxblood is the stylesheet default) and keeps
 * the browser's toolbar color in step with the paper. */
export function applyPalette(id: PaletteId) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (id === DEFAULT_PALETTE) root.removeAttribute('data-palette');
  else root.setAttribute('data-palette', id);

  const palette = PALETTES.find((entry) => entry.id === id) ?? PALETTES[0];
  document
    .querySelector('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')
    ?.setAttribute('content', palette.paper[0]);
  document
    .querySelector('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]')
    ?.setAttribute('content', palette.paper[1]);
}

function readStoredPalette(): PaletteId {
  const stored = safeGetItem(STORAGE_KEYS.PALETTE);
  return isPaletteId(stored) ? stored : DEFAULT_PALETTE;
}

interface PaletteState {
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
}

export const usePaletteStore = create<PaletteState>((set) => ({
  palette: readStoredPalette(),
  setPalette: (id) => {
    safeSetItem(STORAGE_KEYS.PALETTE, id);
    applyPalette(id);
    set({ palette: id });
  },
}));

applyPalette(usePaletteStore.getState().palette);

// Another tab changed the palette
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEYS.PALETTE) return;
    const next = isPaletteId(event.newValue) ? event.newValue : DEFAULT_PALETTE;
    applyPalette(next);
    usePaletteStore.setState({ palette: next });
  });
}
