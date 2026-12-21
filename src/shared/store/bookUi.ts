import type { BookFormStatus, BookWithThumbnail } from '@/shared/types';
import { create } from 'zustand';

type EditorState =
  | {
      open: false;
      mode: 'create';
      bookId?: undefined;
      initialStatus: BookFormStatus;
    }
  | {
      open: true;
      mode: 'create';
      bookId?: undefined;
      initialStatus: BookFormStatus;
    }
  | {
      open: true;
      mode: 'edit';
      bookId: string;
      initialStatus: BookFormStatus;
    };

/** A book just moved from Reading now to finished, kept briefly so Home can
 * strike it through before it leaves the list. */
export interface JustFinished {
  book: BookWithThumbnail;
  index: number;
}

const JUST_FINISHED_MS = 1400;
let justFinishedTimer: ReturnType<typeof setTimeout> | null = null;

interface BookUiState {
  editorState: EditorState;
  justFinished: JustFinished | null;
  markJustFinished: (entry: JustFinished) => void;
  finishBookId: string | null;
  deleteBookId: string | null;
  openCreate: (initialStatus?: BookFormStatus) => void;
  openEdit: (bookId: string) => void;
  closeEditor: () => void;
  openFinish: (bookId: string) => void;
  closeFinish: () => void;
  openDelete: (bookId: string) => void;
  closeDelete: () => void;
  reset: () => void;
}

function initialState(): Pick<
  BookUiState,
  'editorState' | 'finishBookId' | 'deleteBookId' | 'justFinished'
> {
  return {
    editorState: { open: false, mode: 'create', initialStatus: 'next' },
    justFinished: null,
    finishBookId: null,
    deleteBookId: null,
  };
}

export const useBookUiStore = create<BookUiState>((set) => ({
  ...initialState(),
  openCreate: (initialStatus = 'next') =>
    set({ editorState: { open: true, mode: 'create', initialStatus } }),
  openEdit: (bookId) =>
    set({
      editorState: {
        open: true,
        mode: 'edit',
        bookId,
        initialStatus: 'next',
      },
    }),
  closeEditor: () => set({ editorState: initialState().editorState }),
  openFinish: (bookId) => set({ finishBookId: bookId }),
  closeFinish: () => set({ finishBookId: null }),
  openDelete: (bookId) => set({ deleteBookId: bookId }),
  closeDelete: () => set({ deleteBookId: null }),
  markJustFinished: (entry) => {
    if (justFinishedTimer) clearTimeout(justFinishedTimer);
    set({ justFinished: entry });
    justFinishedTimer = setTimeout(() => {
      justFinishedTimer = null;
      set({ justFinished: null });
    }, JUST_FINISHED_MS);
  },
  reset: () => {
    if (justFinishedTimer) clearTimeout(justFinishedTimer);
    justFinishedTimer = null;
    set(initialState());
  },
}));
