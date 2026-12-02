import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import type { PageSizeOption } from '../../hooks/useTableSortAndPagination';

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  pageSize: PageSizeOption;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: PageSizeOption) => void;
  className?: string;
}

const PAGE_SIZE_OPTIONS: { value: PageSizeOption; label: string }[] = [
  { value: 10, label: '10' },
  { value: 30, label: '30' },
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 'all', label: 'Todos' },
];

export const TablePagination: React.FC<TablePaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className = '',
}) => {
  const [pageInput, setPageInput] = useState(String(currentPage));

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  const isAll = pageSize === 'all';
  const disablePrev = isAll || totalItems === 0 || currentPage <= 1;
  const disableNext = isAll || totalItems === 0 || currentPage >= totalPages;

  const commitPageInput = () => {
    const parsed = Number.parseInt(pageInput, 10);
    if (Number.isNaN(parsed)) {
      setPageInput(String(currentPage));
      return;
    }
    const clamped = Math.min(Math.max(1, parsed), totalPages);
    onPageChange(clamped);
    setPageInput(String(clamped));
  };

  const navBtnClass =
    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-600 hover:text-teal-700 dark:hover:border-teal-500 dark:hover:text-teal-400 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-200 disabled:hover:text-slate-700 dark:disabled:hover:border-slate-700 dark:disabled:hover:text-slate-200 transition-colors cursor-pointer';

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 ${className}`}
    >
      {/* Left: info + page size selector */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
          {totalItems === 0
            ? 'Exibindo 0 registro(s)'
            : isAll
              ? `Exibindo todos os ${totalItems} registro(s)`
              : `Exibindo ${startIndex}–${endIndex} de ${totalItems} registro(s)`}
        </span>

        <label className="inline-flex items-center gap-1.5">
          <span className="text-slate-500 dark:text-slate-400">Mostrar:</span>
          <select
            aria-label="Registros por página"
            value={String(pageSize)}
            onChange={(e) => {
              const val = e.target.value;
              onPageSizeChange(val === 'all' ? 'all' : (Number(val) as PageSizeOption));
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
          >
            {PAGE_SIZE_OPTIONS.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Right: navigation controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={disablePrev}
          title="Primeira página"
          aria-label="Primeira página"
          className={navBtnClass}
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Início</span>
        </button>

        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={disablePrev}
          title="Página anterior"
          aria-label="Página anterior"
          className={navBtnClass}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Voltar</span>
        </button>

        <div className="inline-flex items-center gap-1.5 px-1.5 font-mono-tabular">
          <span className="text-slate-500 dark:text-slate-400">Página</span>
          <input
            type="number"
            min={1}
            max={totalPages}
            disabled={isAll || totalItems === 0}
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value)}
            onBlur={commitPageInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitPageInput();
              }
            }}
            aria-label="Ir para página"
            className="w-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-1 text-center text-xs font-mono-tabular font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:opacity-40"
          />
          <span className="text-slate-500 dark:text-slate-400">de {totalPages}</span>
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={disableNext}
          title="Próxima página"
          aria-label="Próxima página"
          className={navBtnClass}
        >
          <span className="hidden sm:inline">Próximo</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={disableNext}
          title="Última página"
          aria-label="Última página"
          className={navBtnClass}
        >
          <span className="hidden lg:inline">Fim</span>
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
