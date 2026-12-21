import { useBookStore } from '@/shared/store/books';
import {
  formatBookCategoryLabel,
  formatBookFormatLabel,
  formatBookRatingLabel,
} from '@/shared/utils/bookPresentation';
import { formatMonthLabel } from '@/shared/utils/date';
import { buildFinishedBookStats } from '@/shared/utils/stats';
import { ChevronLeftIcon, ChevronRightIcon } from '@/shared/components/icons/DrawnIcons';
import { useMemo, useState } from 'react';

const MONTH_KEYS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

/** A short tally: label, count, and a thin pencil-weight bar. */
function TallyList({
  items,
  formatLabel = (label: string) => label,
}: {
  items: { label: string; count: number }[];
  formatLabel?: (label: string) => string;
}) {
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
            <span className={item.count === 0 ? 'text-muted' : 'text-strong'}>
              {formatLabel(item.label)}
            </span>
            <span className="font-mono-ui text-xs text-muted">{item.count}</span>
          </div>
          <div className="tally-track mt-1">
            <div className="tally-bar" style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Columns drawn on a pencil baseline; empty slots stay blank. */
function ColumnChart({
  items,
  formatLabel = (label: string) => label,
  columnsClassName = 'grid-cols-12',
}: {
  items: { label: string; count: number }[];
  formatLabel?: (label: string) => string;
  columnsClassName?: string;
}) {
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div>
      <div className={`column-chart grid ${columnsClassName} items-end gap-1.5 sm:gap-2.5`}>
        {items.map((item) => {
          const heightPercent = item.count === 0 ? 0 : Math.max((item.count / max) * 100, 10);
          return (
            <div key={item.label} className="relative h-32 sm:h-36">
              {item.count > 0 ? (
                <>
                  <span
                    className="font-mono-ui absolute left-1/2 -translate-x-1/2 text-[11px] leading-none text-muted"
                    style={{ bottom: `calc(${heightPercent}% + 5px)` }}
                  >
                    {item.count}
                  </span>
                  <div className="column-bar" style={{ height: `${heightPercent}%` }} />
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className={`mt-2 grid ${columnsClassName} gap-1.5 sm:gap-2.5`}>
        {items.map((item) => (
          <span key={item.label} className="text-center text-[11px] text-muted">
            {formatLabel(item.label)}
          </span>
        ))}
      </div>
    </div>
  );
}

function Stepper({
  value,
  onPrevious,
  onNext,
  canPrevious,
  canNext,
  previousLabel,
  nextLabel,
}: {
  value: number;
  onPrevious: () => void;
  onNext: () => void;
  canPrevious: boolean;
  canNext: boolean;
  previousLabel: string;
  nextLabel: string;
}) {
  const buttonClass =
    'grid h-9 w-9 place-items-center rounded-full text-strong transition hover:text-accent disabled:cursor-not-allowed disabled:opacity-30';
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={previousLabel}
        onClick={onPrevious}
        disabled={!canPrevious}
        className={buttonClass}
      >
        <ChevronLeftIcon className="h-4 w-4" />
      </button>
      <span className="font-mono-ui min-w-[3rem] text-center text-sm text-strong">{value}</span>
      <button
        type="button"
        aria-label={nextLabel}
        onClick={onNext}
        disabled={!canNext}
        className={buttonClass}
      >
        <ChevronRightIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function StatsPage() {
  const books = useBookStore((state) => state.books);
  const stats = buildFinishedBookStats(books);

  const availableYears = useMemo(
    () => stats.perYear.map((item) => Number(item.label)).sort((a, b) => a - b),
    [stats.perYear],
  );
  const latestYear = availableYears[availableYears.length - 1] ?? new Date().getFullYear();
  const [requestedYear, setSelectedYear] = useState<number>(latestYear);
  const selectedYear = availableYears.includes(requestedYear) ? requestedYear : latestYear;

  const monthCountByLabel = useMemo(
    () => new Map(stats.perMonth.map((item) => [item.label, item.count])),
    [stats.perMonth],
  );

  const monthsForSelectedYear = useMemo(() => {
    return MONTH_KEYS.map((monthKey) => {
      const label = `${selectedYear}-${monthKey}`;
      return {
        label,
        count: monthCountByLabel.get(label) ?? 0,
      };
    });
  }, [monthCountByLabel, selectedYear]);

  const selectedYearTotal =
    stats.perYear.find((item) => Number(item.label) === selectedYear)?.count ?? 0;
  const selectedYearIndex = availableYears.indexOf(selectedYear);
  const currentYear = new Date().getFullYear();
  const finishedThisYear =
    stats.perYear.find((item) => Number(item.label) === currentYear)?.count ?? 0;

  const centuryGroups = useMemo(() => {
    const groups = new Map<number, { label: string; count: number }[]>();

    for (const item of stats.decadeSpread) {
      const decade = Number.parseInt(item.label, 10);
      if (Number.isNaN(decade)) continue;
      const century = Math.floor(decade / 100) * 100;
      const existing = groups.get(century) ?? [];
      existing.push(item);
      groups.set(century, existing);
    }

    return [...groups.entries()]
      .map(([century, items]) => ({
        century,
        items: items.sort((left, right) => left.label.localeCompare(right.label)),
      }))
      .sort((left, right) => left.century - right.century);
  }, [stats.decadeSpread]);

  const availableCenturies = centuryGroups.map((group) => group.century);
  const latestCentury =
    availableCenturies[availableCenturies.length - 1] ??
    Math.floor(new Date().getFullYear() / 100) * 100;
  const [requestedCentury, setSelectedCentury] = useState<number>(latestCentury);
  const selectedCentury = availableCenturies.includes(requestedCentury)
    ? requestedCentury
    : latestCentury;

  const selectedCenturyIndex = availableCenturies.indexOf(selectedCentury);
  // Show all ten decades of the century, so gaps read as gaps
  const selectedCenturyItems = useMemo(() => {
    const found = centuryGroups.find((group) => group.century === selectedCentury)?.items ?? [];
    const counts = new Map(found.map((item) => [Number.parseInt(item.label, 10), item.count]));
    return Array.from({ length: 10 }, (_, index) => {
      const decade = selectedCentury + index * 10;
      return { label: `${decade}s`, count: counts.get(decade) ?? 0 };
    });
  }, [centuryGroups, selectedCentury]);
  const selectedCenturyTotal = selectedCenturyItems.reduce((sum, item) => sum + item.count, 0);

  if (stats.finished.length === 0) {
    return (
      <p className="empty-note mt-8">
        Numbers appear here once you finish a book and give it a rating.
      </p>
    );
  }

  const ratingItems = Object.entries(stats.ratingDistribution).map(([label, count]) => ({
    label,
    count,
  }));
  const categoryItems = Object.entries(stats.categoryBreakdown).map(([label, count]) => ({
    label,
    count,
  }));
  const formatItems = Object.entries(stats.formatBreakdown).map(([label, count]) => ({
    label,
    count,
  }));

  return (
    <div className="stats-page mt-6 space-y-12">
      <section aria-label="At a glance" className="grid grid-cols-3 gap-4">
        <Figure value={stats.finished.length} caption="books read" />
        <Figure value={finishedThisYear} caption={`in ${currentYear}`} />
        <Figure value={stats.ratingDistribution.loved ?? 0} caption="loved" />
      </section>

      <section aria-labelledby="stats-months">
        <div className="flex items-end justify-between gap-3">
          <h2 id="stats-months" className="section-label !m-0">
            <span>Month by month</span>
          </h2>
          <Stepper
            value={selectedYear}
            previousLabel="Previous year"
            nextLabel="Next year"
            canPrevious={selectedYearIndex > 0}
            canNext={selectedYearIndex >= 0 && selectedYearIndex < availableYears.length - 1}
            onPrevious={() => setSelectedYear(availableYears[selectedYearIndex - 1])}
            onNext={() => setSelectedYear(availableYears[selectedYearIndex + 1])}
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          <span className="font-display text-lg text-strong">{selectedYearTotal}</span>{' '}
          {selectedYearTotal === 1 ? 'book' : 'books'} finished in {selectedYear}
        </p>
        <div className="mt-5">
          <ColumnChart
            items={monthsForSelectedYear}
            formatLabel={(label) => formatMonthLabel(label).slice(0, 1)}
          />
        </div>
      </section>

      <section className="grid gap-10 sm:grid-cols-3 sm:gap-8">
        <div>
          <h2 className="section-label section-label--small !m-0">
            <span>Ratings</span>
          </h2>
          <div className="mt-5">
            <TallyList
              items={ratingItems}
              formatLabel={(label) =>
                formatBookRatingLabel(label as Parameters<typeof formatBookRatingLabel>[0])
              }
            />
          </div>
        </div>
        <div>
          <h2 className="section-label section-label--small !m-0">
            <span>Kinds</span>
          </h2>
          <div className="mt-5">
            <TallyList
              items={categoryItems}
              formatLabel={(label) =>
                formatBookCategoryLabel(label as Parameters<typeof formatBookCategoryLabel>[0])
              }
            />
          </div>
        </div>
        <div>
          <h2 className="section-label section-label--small !m-0">
            <span>Formats</span>
          </h2>
          <div className="mt-5">
            <TallyList
              items={formatItems}
              formatLabel={(label) =>
                formatBookFormatLabel(label as Parameters<typeof formatBookFormatLabel>[0])
              }
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="stats-authors">
        <h2 id="stats-authors" className="section-label !m-0">
          <span>Authors</span>
        </h2>
        <ol className="mt-3">
          {stats.topAuthors.map((author, index) => (
            <li key={author.author} className="ruled-row flex items-baseline gap-4 py-2.5">
              <span className="font-mono-ui w-6 text-xs text-accent">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="font-display min-w-0 flex-1 truncate text-lg text-strong">
                {author.author}
              </span>
              <span className="font-mono-ui text-xs text-muted">
                {author.count} {author.count === 1 ? 'book' : 'books'}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="stats-decades">
        <div className="flex items-end justify-between gap-3">
          <h2 id="stats-decades" className="section-label !m-0">
            <span>When they were written</span>
          </h2>
          <Stepper
            value={selectedCentury}
            previousLabel="Previous hundred years"
            nextLabel="Next hundred years"
            canPrevious={selectedCenturyIndex > 0}
            canNext={
              selectedCenturyIndex >= 0 && selectedCenturyIndex < availableCenturies.length - 1
            }
            onPrevious={() => setSelectedCentury(availableCenturies[selectedCenturyIndex - 1])}
            onNext={() => setSelectedCentury(availableCenturies[selectedCenturyIndex + 1])}
          />
        </div>
        <p className="mt-3 text-sm text-muted">
          <span className="font-display text-lg text-strong">{selectedCenturyTotal}</span>{' '}
          {selectedCenturyTotal === 1 ? 'book' : 'books'} published in the {selectedCentury}s
        </p>
        <div className="mt-5">
          <ColumnChart
            items={selectedCenturyItems}
            columnsClassName="grid-cols-10"
            formatLabel={(label) => `’${label.slice(2, 4)}`}
          />
        </div>
      </section>
    </div>
  );
}

function Figure({ value, caption }: { value: string | number; caption: string }) {
  return (
    <div className="min-w-0">
      <p className="font-display truncate text-5xl font-semibold leading-none text-strong sm:text-6xl">
        {value}
      </p>
      <p className="mt-2 text-sm text-muted">{caption}</p>
    </div>
  );
}
