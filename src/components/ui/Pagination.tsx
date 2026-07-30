import { ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  rangeStart?: number;
  rangeEnd?: number;
  total?: number;
}

function pagesToShow(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '…')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('…');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('…');
  pages.push(total);
  return pages;
}

export function Pagination({ currentPage, totalPages, onPageChange, rangeStart, rangeEnd, total }: PaginationProps) {
  if (totalPages <= 1 && !total) return null;

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      {total !== undefined && (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {total === 0 ? 'Aucun résultat' : <>Affichage <span className="font-semibold text-slate-700 dark:text-slate-200">{rangeStart}–{rangeEnd}</span> sur <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span></>}
        </p>
      )}
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:hover:bg-white/5"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pagesToShow(currentPage, totalPages).map((p, i) =>
            p === '…' ? (
              <span key={`e${i}`} className="px-1.5 text-slate-400">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPageChange(p)}
                className={clsx(
                  'h-9 min-w-9 rounded-lg px-2 text-sm font-medium transition',
                  p === currentPage
                    ? 'bg-primary-600 text-white shadow-soft'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
                )}
              >
                {p}
              </button>
            )
          )}
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:hover:bg-white/5"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
