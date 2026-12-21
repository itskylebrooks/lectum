# Lectum — A Quiet, Offline Reading Tracker

Lectum keeps track of what you are reading now, what comes next, and what you have finished. It runs entirely in your browser: no account, no server, no sync. Your books stay on your device.

The design is "Paper & Pencil": paper and ink colors, serif type, and marks that look drawn by hand — circled choices, underlined headings, and a pencil line through a book when you finish it. Oxblood on cream is the default, with five more palettes to pick from.

## Screenshots

<p>
  <img src="docs/screenshots/home-phone.png" alt="Home on a phone: the book you are reading now, and a numbered Up next list" width="260" />
  <img src="docs/screenshots/library-phone.png" alt="Library on a phone: finished books grouped by year" width="260" />
  <img src="docs/screenshots/stats-phone.png" alt="Stats on a phone: totals, a month-by-month chart and ratings" width="260" />
</p>

![Home on desktop, light theme](docs/screenshots/home-desktop.png)

![Library on desktop, dark theme](docs/screenshots/library-desktop-dark.png)

Two of the other palettes, Ink blue in light and Bottle green in dark:

<p>
  <img src="docs/screenshots/palette-ink-blue-phone.png" alt="Home in the Ink blue palette, light theme" width="260" />
  <img src="docs/screenshots/palette-bottle-green-dark-phone.png" alt="Home in the Bottle green palette, dark theme" width="260" />
</p>

## Features

### Reading

- Add, edit and delete books, with an optional cover image you can crop
- Three states: **Reading now**, **Up next** and **Finished**
- Start a book from Up next in one tap
- Finish a book with a date and a rating (Loved, Liked, Mixed, Disliked, Abandoned)
- Reopen a finished book

### Library

- Finished books as covers, grouped by the year you read them
- A note at the top with how many books you have finished and the latest one
- Filters for rating, format (Print, Digital, Audiobook) and kind (Fiction, Non-fiction), tucked behind one button
- Sort by date finished, title, author or year published

### Stats

- Books read in total, this year, and loved
- A month-by-month chart you can step through by year
- Ratings, kinds, formats and your most-read authors

### Settings

- Theme: match system, light or dark
- Palette: Oxblood, Ink blue, Bottle green, Sepia, Plum or Graphite — each changes the paper, ink and accent, in light and dark
- Date format: DD/MM or MM/DD
- Export and import your books as JSON (imports are checked before they are applied)
- Install as an app (PWA)
- Erase everything and start over

### Motion

Motion stays quiet: pages fade in and dialogs settle like a sheet of paper. The pencil only draws when you do something — a circle when you pick a choice or switch pages, a line through a book when you finish it. Everything respects `prefers-reduced-motion`.

## Privacy & data

- No account, no tracking, no network calls for your data
- Books are stored in IndexedDB on your device (with an in-memory fallback)
- Export a JSON backup whenever you like; clearing browser data removes your books

## Tech stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Zustand
- Framer Motion
- date-fns
- Vitest + Testing Library

## Getting started

```bash
pnpm install
pnpm run dev
```

### Local HTTPS dev (optional)

Use `mkcert` for trusted local certs:

1. Install mkcert (macOS): `brew install mkcert nss` and run `mkcert -install`
2. Generate certs:

```bash
mkdir -p certs
pnpm run gen:certs
```

3. Start with host mode:

```bash
pnpm run dev:host
```

Build + preview:

```bash
pnpm run build
pnpm run preview
```

Run full CI checks locally:

```bash
pnpm run check
```

## Project structure

High-level layout:

- `src/`
  - `App.tsx`, `main.tsx` - app shell and routing
  - `domain/` - pure book creation and reading-state transitions
  - `application/` - persistence contracts used by application state
  - `infrastructure/` - IndexedDB repository, schema metadata, and migrations
  - `features/`
    - `home/` - current reading and next queue
    - `library/` - finished-books browsing, filters, sorting
    - `stats/` - aggregated reading insights and charts
  - `shared/`
    - `store/` - application data state, UI state, and preferences
    - `components/` - reusable UI components and modals
    - `utils/` - stats, storage, import/export, date helpers
    - `types/` - shared type definitions
    - `styles/` - design tokens (`index.css`), the pencil marks (`pencil.css`) and the palettes (`palettes.css`)
    - `animations/` - page motion and reduced-motion handling
- `public/` - icons, fonts, web manifest
- `docs/screenshots/` - images used in this README
- `dev-dist/` - generated service worker artifacts

## Contributing

PRs are welcome.

- Keep changes scoped and easy to review
- Add or update tests when behavior changes
- Keep Lectum offline: no accounts, servers or sync
- Run `pnpm run check` before committing

## License

Original work by Kyle Brooks.
