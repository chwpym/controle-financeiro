import { useCallback, useEffect, useMemo, useState } from 'react';

export type SortDirection = 'asc' | 'desc';
export type PageSizeOption = 10 | 30 | 50 | 100 | 'all';

const VALID_PAGE_SIZES: readonly PageSizeOption[] = [10, 30, 50, 100, 'all'];

function readStoredPageSize(storageKey: string | undefined, fallback: PageSizeOption): PageSizeOption {
  if (!storageKey || typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    if (raw === 'all') return 'all';
    const num = Number(raw);
    if (VALID_PAGE_SIZES.includes(num as PageSizeOption)) return num as PageSizeOption;
  } catch {
    // Ignore storage errors (e.g. private mode)
  }
  return fallback;
}

export interface UseTableSortAndPaginationOptions<T, K extends string> {
  items: T[];
  comparators: Record<K, (a: T, b: T) => number>;
  initialSortKey?: NoInfer<K> | null;
  initialSortDirection?: SortDirection;
  initialPageSize?: PageSizeOption;
  storageKey?: string;
}

export interface UseTableSortAndPaginationResult<T, K extends string> {
  sortKey: K | null;
  sortDirection: SortDirection;
  toggleSort: (key: K) => void;
  pageSize: PageSizeOption;
  setPageSize: (size: PageSizeOption) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  goToPage: (page: number) => void;
  sortedItems: T[];
  paginatedItems: T[];
}

export function useTableSortAndPagination<T, K extends string>({
  items,
  comparators,
  initialSortKey = null,
  initialSortDirection = 'asc',
  initialPageSize = 30,
  storageKey,
}: UseTableSortAndPaginationOptions<T, K>): UseTableSortAndPaginationResult<T, K> {
  const [sortKey, setSortKey] = useState<K | null>(initialSortKey);
  const [sortDirection, setSortDirection] = useState<SortDirection>(initialSortDirection);
  const [pageSize, setPageSizeState] = useState<PageSizeOption>(() =>
    readStoredPageSize(storageKey, initialPageSize)
  );
  const [page, setPage] = useState<number>(1);

  const toggleSort = useCallback((key: K) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        setSortDirection((prevDir) => (prevDir === 'asc' ? 'desc' : 'asc'));
        return prevKey;
      }
      setSortDirection('asc');
      return key;
    });
  }, []);

  const setPageSize = useCallback(
    (size: PageSizeOption) => {
      setPageSizeState(size);
      if (storageKey && typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(storageKey, String(size));
        } catch {
          // Ignore storage errors
        }
      }
    },
    [storageKey]
  );

  // Reset to page 1 whenever pageSize, sorting, or filtered list size changes
  useEffect(() => {
    setPage(1);
  }, [pageSize, sortKey, sortDirection, items.length]);

  const sortedItems = useMemo(() => {
    if (!sortKey) return items;
    const comparator = comparators[sortKey];
    if (!comparator) return items;
    const factor = sortDirection === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => comparator(a, b) * factor);
  }, [items, comparators, sortKey, sortDirection]);

  const totalItems = sortedItems.length;
  const totalPages =
    pageSize === 'all' || totalItems === 0 ? 1 : Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  const goToPage = useCallback(
    (targetPage: number) => {
      const normalized = Number.isFinite(targetPage) ? Math.trunc(targetPage) : 1;
      setPage(Math.min(Math.max(1, normalized), totalPages));
    },
    [totalPages]
  );

  const { paginatedItems, startIndex, endIndex } = useMemo(() => {
    if (totalItems === 0) {
      return { paginatedItems: [] as T[], startIndex: 0, endIndex: 0 };
    }
    if (pageSize === 'all') {
      return { paginatedItems: sortedItems, startIndex: 1, endIndex: totalItems };
    }
    const zeroStart = (currentPage - 1) * pageSize;
    const zeroEnd = Math.min(zeroStart + pageSize, totalItems);
    return {
      paginatedItems: sortedItems.slice(zeroStart, zeroEnd),
      startIndex: zeroStart + 1,
      endIndex: zeroEnd,
    };
  }, [sortedItems, totalItems, pageSize, currentPage]);

  return {
    sortKey,
    sortDirection,
    toggleSort,
    pageSize,
    setPageSize,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
    goToPage,
    sortedItems,
    paginatedItems,
  };
}
