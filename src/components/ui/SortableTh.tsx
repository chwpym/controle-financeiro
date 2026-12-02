import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import type { SortDirection } from '../../hooks/useTableSortAndPagination';

interface SortableThProps<K extends string> {
  label: string;
  sortKey: K;
  activeSortKey: K | null;
  sortDirection: SortDirection;
  onSort: (key: K) => void;
  align?: 'left' | 'right';
  className?: string;
}

export function SortableTh<K extends string>({
  label,
  sortKey,
  activeSortKey,
  sortDirection,
  onSort,
  align = 'left',
  className = '',
}: SortableThProps<K>) {
  const isActive = activeSortKey === sortKey;
  const ariaSort = isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none';

  return (
    <th aria-sort={ariaSort} className={className}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`inline-flex items-center gap-1 uppercase tracking-wider font-semibold hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer ${
          align === 'right' ? 'flex-row-reverse ml-auto' : ''
        } ${isActive ? 'text-teal-700 dark:text-teal-400' : ''}`}
      >
        <span>{label}</span>
        {!isActive ? (
          <ArrowUpDown className="w-3.5 h-3.5 opacity-40 shrink-0" aria-hidden="true" />
        ) : sortDirection === 'asc' ? (
          <ArrowUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
        ) : (
          <ArrowDown className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
        )}
      </button>
    </th>
  );
}
