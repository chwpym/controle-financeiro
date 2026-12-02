import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, renderHook, act } from '@testing-library/react';
import { useTableSortAndPagination } from '../../../hooks/useTableSortAndPagination';
import { SortableTh } from '../SortableTh';
import { TablePagination } from '../TablePagination';

interface MockRow {
  id: number;
  name: string;
  amount: number;
  date: string;
}

const makeRows = (count: number): MockRow[] =>
  Array.from({ length: count }, (_, idx) => ({
    id: idx + 1,
    name: `Item ${String(count - idx).padStart(2, '0')}`,
    amount: (idx + 1) * 100,
    date: `2026-01-${String((idx % 28) + 1).padStart(2, '0')}`,
  }));

const comparators = {
  name: (a: MockRow, b: MockRow) => a.name.localeCompare(b.name, 'pt-BR'),
  amount: (a: MockRow, b: MockRow) => a.amount - b.amount,
  date: (a: MockRow, b: MockRow) => a.date.localeCompare(b.date),
};

describe('useTableSortAndPagination', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('sorts ascending and toggles to descending on same key, resets to asc on new key', () => {
    const items = makeRows(5);
    const { result } = renderHook(() =>
      useTableSortAndPagination({
        items,
        comparators,
        initialSortKey: 'amount',
        initialSortDirection: 'asc',
        initialPageSize: 10,
      })
    );

    expect(result.current.sortedItems.map((r) => r.amount)).toEqual([100, 200, 300, 400, 500]);

    act(() => {
      result.current.toggleSort('amount');
    });
    expect(result.current.sortDirection).toBe('desc');
    expect(result.current.sortedItems.map((r) => r.amount)).toEqual([500, 400, 300, 200, 100]);

    act(() => {
      result.current.toggleSort('name');
    });
    expect(result.current.sortKey).toBe('name');
    expect(result.current.sortDirection).toBe('asc');
    expect(result.current.sortedItems[0].name).toBe('Item 01');
  });

  it('paginates correctly, clamps goToPage, and resets to page 1 on pageSize or sort change', () => {
    const items = makeRows(45);
    const { result } = renderHook(() =>
      useTableSortAndPagination({
        items,
        comparators,
        initialSortKey: 'amount',
        initialPageSize: 10,
        storageKey: 'test_page_size',
      })
    );

    expect(result.current.totalPages).toBe(5);
    expect(result.current.paginatedItems).toHaveLength(10);
    expect(result.current.startIndex).toBe(1);
    expect(result.current.endIndex).toBe(10);

    act(() => {
      result.current.goToPage(3);
    });
    expect(result.current.currentPage).toBe(3);
    expect(result.current.startIndex).toBe(21);
    expect(result.current.endIndex).toBe(30);

    // Out-of-bounds clamping
    act(() => {
      result.current.goToPage(999);
    });
    expect(result.current.currentPage).toBe(5);
    expect(result.current.paginatedItems).toHaveLength(5);

    act(() => {
      result.current.goToPage(-2);
    });
    expect(result.current.currentPage).toBe(1);

    // Changing pageSize resets to page 1 and persists
    act(() => {
      result.current.goToPage(4);
    });
    act(() => {
      result.current.setPageSize(30);
    });
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalPages).toBe(2);
    expect(result.current.paginatedItems).toHaveLength(30);
    expect(window.localStorage.getItem('test_page_size')).toBe('30');

    // Switching to 'all'
    act(() => {
      result.current.setPageSize('all');
    });
    expect(result.current.totalPages).toBe(1);
    expect(result.current.paginatedItems).toHaveLength(45);
  });
});

describe('TablePagination & SortableTh UI', () => {
  const Harness: React.FC<{ count?: number }> = ({ count = 45 }) => {
    const items = React.useMemo(() => makeRows(count), [count]);
    const table = useTableSortAndPagination({
      items,
      comparators,
      initialSortKey: 'amount',
      initialPageSize: 10,
    });

    return (
      <div>
        <table>
          <thead>
            <tr>
              <SortableTh
                label="Valor"
                sortKey="amount"
                activeSortKey={table.sortKey}
                sortDirection={table.sortDirection}
                onSort={table.toggleSort}
              />
            </tr>
          </thead>
        </table>
        <TablePagination
          currentPage={table.currentPage}
          totalPages={table.totalPages}
          totalItems={table.totalItems}
          startIndex={table.startIndex}
          endIndex={table.endIndex}
          pageSize={table.pageSize}
          onPageChange={table.goToPage}
          onPageSizeChange={table.setPageSize}
        />
      </div>
    );
  };

  it('navigates with Início, Voltar, Próximo, Fim, page input with clamp, and pageSize select', () => {
    render(<Harness count={45} />);

    expect(screen.getByText('Exibindo 1–10 de 45 registro(s)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Primeira página' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();

    // Next page
    fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    expect(screen.getByText('Exibindo 11–20 de 45 registro(s)')).toBeInTheDocument();

    // Last page
    fireEvent.click(screen.getByRole('button', { name: 'Última página' }));
    expect(screen.getByText('Exibindo 41–45 de 45 registro(s)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Última página' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeDisabled();

    // Previous page
    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));
    expect(screen.getByText('Exibindo 31–40 de 45 registro(s)')).toBeInTheDocument();

    // First page
    fireEvent.click(screen.getByRole('button', { name: 'Primeira página' }));
    expect(screen.getByText('Exibindo 1–10 de 45 registro(s)')).toBeInTheDocument();

    // Direct input with Enter + clamp
    const input = screen.getByLabelText('Ir para página') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByText('Exibindo 21–30 de 45 registro(s)')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '99' } });
    fireEvent.blur(input);
    expect(screen.getByText('Exibindo 41–45 de 45 registro(s)')).toBeInTheDocument();
    expect(input.value).toBe('5');

    // Change page size to 30 and Todos
    const select = screen.getByLabelText('Registros por página');
    fireEvent.change(select, { target: { value: '30' } });
    expect(screen.getByText('Exibindo 1–30 de 45 registro(s)')).toBeInTheDocument();

    fireEvent.change(select, { target: { value: 'all' } });
    expect(screen.getByText('Exibindo todos os 45 registro(s)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Próxima página' })).toBeDisabled();

    // SortableTh aria-sort toggle
    const th = screen.getByRole('columnheader');
    expect(th).toHaveAttribute('aria-sort', 'ascending');
    fireEvent.click(screen.getByRole('button', { name: 'Valor' }));
    expect(th).toHaveAttribute('aria-sort', 'descending');
  });
});
