import BookDetailsModal from '@/shared/components/books/BookDetailsModal';
import BookThumbnailCard from '@/shared/components/books/BookThumbnailCard';
import { FilterIcon, SortIcon } from '@/shared/components/icons/DrawnIcons';
import DropdownSelect, {
  type DropdownSelectOption,
} from '@/shared/components/inputs/DropdownSelect';
import { useBookUiStore } from '@/shared/store/bookUi';
import { useBookStore } from '@/shared/store/books';
import type {
  BookCategory,
  BookFormat,
  BookRating,
  FinishedBook,
  LibrarySort,
} from '@/shared/types';
import { selectFinishedBooks, sortFinishedBooks } from '@/shared/utils/stats';
import DrawnOval from '@/shared/components/icons/DrawnOval';
import { useMemo, useState } from 'react';

const sortOptions: Array<DropdownSelectOption<LibrarySort>> = [
  { value: 'finishedDesc', label: 'Newest finished' },
  { value: 'finishedAsc', label: 'Oldest finished' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'publicationYearDesc', label: 'Newest published' },
  { value: 'publicationYearAsc', label: 'Oldest published' },
];

const ratingOptions: Array<DropdownSelectOption<BookRating | 'all'>> = [
  { value: 'all', label: 'Any' },
  { value: 'loved', label: 'Loved' },
  { value: 'liked', label: 'Liked' },
  { value: 'mixed', label: 'Mixed' },
  { value: 'disliked', label: 'Disliked' },
  { value: 'abandoned', label: 'Abandoned' },
];

const formatOptions: Array<DropdownSelectOption<BookFormat | 'all'>> = [
  { value: 'all', label: 'Any' },
  { value: 'print', label: 'Print' },
  { value: 'digital', label: 'Digital' },
  { value: 'audiobook', label: 'Audiobook' },
];

const categoryOptions: Array<DropdownSelectOption<BookCategory | 'all'>> = [
  { value: 'all', label: 'Any' },
  { value: 'fiction', label: 'Fiction' },
  { value: 'non-fiction', label: 'Non-fiction' },
];

interface BookGroup {
  key: string;
  heading: string | null;
  books: FinishedBook[];
}

export default function LibraryPage() {
  const books = useBookStore((state) => state.books);
  const openEdit = useBookUiStore((state) => state.openEdit);
  const openFinish = useBookUiStore((state) => state.openFinish);
  const startBook = useBookStore((state) => state.startBook);
  const reopenBook = useBookStore((state) => state.reopenBook);
  const openDelete = useBookUiStore((state) => state.openDelete);
  const [ratingFilter, setRatingFilter] = useState<BookRating | 'all'>('all');
  const [formatFilter, setFormatFilter] = useState<BookFormat | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<BookCategory | 'all'>('all');
  const [sort, setSort] = useState<LibrarySort>('finishedDesc');
  const [selectedBook, setSelectedBook] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const finishedCount = useMemo(() => selectFinishedBooks(books).length, [books]);
  const filteredBooks = useMemo(() => {
    return sortFinishedBooks(selectFinishedBooks(books), sort).filter((book) => {
      if (ratingFilter !== 'all' && book.rating !== ratingFilter) return false;
      if (formatFilter !== 'all' && book.format !== formatFilter) return false;
      if (categoryFilter !== 'all' && book.category !== categoryFilter) return false;
      return true;
    });
  }, [books, categoryFilter, formatFilter, ratingFilter, sort]);

  // Sorted by date finished, the shelf reads as a diary: one heading per year.
  const groups = useMemo<BookGroup[]>(() => {
    if (sort !== 'finishedDesc' && sort !== 'finishedAsc') {
      return [{ key: 'all', heading: null, books: filteredBooks }];
    }
    const byYear: BookGroup[] = [];
    for (const book of filteredBooks) {
      const year = book.dateFinished.slice(0, 4);
      const last = byYear[byYear.length - 1];
      if (last && last.key === year) last.books.push(book);
      else byYear.push({ key: year, heading: year, books: [book] });
    }
    return byYear;
  }, [filteredBooks, sort]);

  const activeFilterCount = [ratingFilter, formatFilter, categoryFilter].filter(
    (value) => value !== 'all',
  ).length;
  const selectedBookData = books.find((b) => b.id === selectedBook) ?? null;
  const latestTitle = useMemo(() => {
    let latest: FinishedBook | null = null;
    for (const book of filteredBooks) {
      if (!latest || book.dateFinished > latest.dateFinished) latest = book;
    }
    return latest?.title ?? null;
  }, [filteredBooks]);

  function resetFilters() {
    setRatingFilter('all');
    setFormatFilter('all');
    setCategoryFilter('all');
  }

  return (
    <div className="library-page mt-4">
      <div className="flex items-center gap-2">
        <MarginNote
          shown={filteredBooks.length}
          total={finishedCount}
          filtered={activeFilterCount > 0}
          latest={latestTitle}
        />
        <button
          type="button"
          onClick={() => setFiltersOpen((current) => !current)}
          aria-expanded={filtersOpen}
          aria-controls="library-filters"
          aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} on` : 'Filters'}
          title="Filter"
          className={`pencil-ring relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:text-accent ${filtersOpen || activeFilterCount > 0 ? 'text-accent' : 'text-strong'}`}
        >
          <FilterIcon className="h-[18px] w-[18px]" />
          {activeFilterCount > 0 ? <span className="filter-dot" aria-hidden /> : null}
        </button>
        <DropdownSelect
          label="Sort books"
          value={sort}
          options={sortOptions}
          onChange={setSort}
          align="end"
          triggerClassName="pencil-ring grid h-11 w-11 shrink-0 place-items-center rounded-full text-strong transition hover:text-accent"
          trigger={<SortIcon className="h-[18px] w-[18px]" />}
        />
      </div>

      <div
        id="library-filters"
        className={`filter-collapse ${filtersOpen ? 'filter-collapse--open' : ''}`}
        aria-hidden={!filtersOpen}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="filter-panel mt-3">
            <FilterRow
              label="Rating"
              value={ratingFilter}
              options={ratingOptions}
              onChange={setRatingFilter}
            />
            <FilterRow
              label="Format"
              value={formatFilter}
              options={formatOptions}
              onChange={setFormatFilter}
            />
            <FilterRow
              label="Kind"
              value={categoryFilter}
              options={categoryOptions}
              onChange={setCategoryFilter}
            />
            {activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 h-10 text-sm text-accent underline decoration-dotted underline-offset-4"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <p className="empty-note !mx-0 mt-8">
          {finishedCount === 0
            ? 'Books you finish land here, grouped by the year you read them.'
            : 'No books match these filters.'}
        </p>
      ) : (
        <div className="mt-4 space-y-8">
          {groups.map((group) => (
            <section key={group.key} aria-label={group.heading ?? 'Finished books'}>
              {group.heading ? (
                <h2 className="year-rule">
                  <span className="font-display text-2xl font-semibold text-strong">
                    {group.heading}
                  </span>
                  <span className="font-display ml-auto text-[0.95rem] italic text-muted">
                    {group.books.length} {group.books.length === 1 ? 'book' : 'books'}
                  </span>
                </h2>
              ) : null}
              <div className="library-grid mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
                {group.books.map((book) => (
                  <BookThumbnailCard
                    key={book.id}
                    book={book}
                    loved={book.rating === 'loved'}
                    onClick={() => setSelectedBook(book.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <BookDetailsModal
        open={selectedBookData !== null}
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

function FilterRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<DropdownSelectOption<T>>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-start gap-3 py-1" role="radiogroup" aria-label={label}>
      <span className="field-label w-16 shrink-0 pt-2.5">{label}</span>
      <div className="-ml-2 flex flex-wrap gap-x-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className="pencil-choice h-10 rounded-full px-2.5 text-[0.95rem]"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A note in the margin: the count circled in pencil, and the latest book. */
function MarginNote({
  shown,
  total,
  filtered,
  latest,
}: {
  shown: number;
  total: number;
  filtered: boolean;
  latest: string | null;
}) {
  if (total === 0) return <div className="min-w-0 flex-1" />;

  const noun = (filtered ? total : shown) === 1 ? 'book' : 'books';
  const tail = filtered
    ? shown === 0
      ? 'none match'
      : latest
        ? 'most recently'
        : null
    : latest
      ? 'most recently'
      : null;

  return (
    <p className="margin-note font-display min-w-0 flex-1 text-[1.1rem] italic leading-snug text-strong">
      <span className="relative mr-1 inline-block px-2.5 not-italic">
        <span className="font-semibold text-accent">{shown}</span>
        <DrawnOval key={shown} className="margin-note-ring" />
      </span>{' '}
      {filtered ? `of ${total} ${noun}` : `${noun} so far`}
      {tail ? (
        <>
          <span className="text-muted">, {tail}</span>
          {tail === 'most recently' && latest ? <> {latest}</> : null}
        </>
      ) : null}
    </p>
  );
}
