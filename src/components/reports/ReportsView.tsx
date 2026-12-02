import React, { useMemo } from 'react';
import { useTableSortAndPagination } from '../../hooks/useTableSortAndPagination';
import type { Category, Company, Contact, Transaction } from '../../types';
import { isOverdue } from '../../utils/format';
import { DateRangeFilter } from '../DateRangeFilter';
import { TablePagination } from '../ui/TablePagination';
import { ReportActionsBar } from './ReportActionsBar';
import { ReportCategoryBreakdown, type ReportSortKey } from './ReportCategoryBreakdown';
import { ReportExecutiveKpis } from './ReportExecutiveKpis';
import { ReportFiltersBar } from './ReportFiltersBar';
import { useReportFilters } from './useReportFilters';

interface ReportsViewProps {
  username: string;
  selectedMonth: string;
  transactions: Transaction[];
  categories: Category[];
  contacts: Contact[];
  companies?: Company[];
  selectedCompanyId?: string | 'all';
  onOpenConsult: (tx: Transaction) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  username,
  selectedMonth,
  transactions,
  categories,
  contacts,
  companies = [],
  selectedCompanyId = 'all',
  onOpenConsult,
}) => {
  const f = useReportFilters({ selectedMonth, transactions, categories, contacts });

  const comparators = useMemo<Record<ReportSortKey, (a: Transaction, b: Transaction) => number>>(
    () => ({
      dueDate: (a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''),
      description: (a, b) => a.description.localeCompare(b.description, 'pt-BR'),
      category: (a, b) => {
        const catA = (a.categoryId && f.catMap.get(a.categoryId)?.name) || 'Sem categoria';
        const catB = (b.categoryId && f.catMap.get(b.categoryId)?.name) || 'Sem categoria';
        return catA.localeCompare(catB, 'pt-BR');
      },
      contact: (a, b) => {
        const contactA = (a.contactId && f.contactMap.get(a.contactId)?.name) || '';
        const contactB = (b.contactId && f.contactMap.get(b.contactId)?.name) || '';
        return contactA.localeCompare(contactB, 'pt-BR');
      },
      status: (a, b) => {
        const rank = (tx: Transaction) =>
          tx.status === 'settled' ? 2 : isOverdue(tx, f.today) ? 0 : 1;
        return rank(a) - rank(b);
      },
      amountCents: (a, b) => {
        const valA = a.type === 'receivable' ? a.amountCents : -a.amountCents;
        const valB = b.type === 'receivable' ? b.amountCents : -b.amountCents;
        return valA - valB;
      },
    }),
    [f.catMap, f.contactMap, f.today]
  );

  const table = useTableSortAndPagination<Transaction, ReportSortKey>({
    items: f.scopedTransactions,
    comparators,
    initialSortKey: 'dueDate',
    initialSortDirection: 'asc',
    initialPageSize: 30,
    storageKey: 'cf_page_size_reports',
  });

  return (
    <div className="space-y-6">
      {/* Header Controls, Date Filter, Granular Filters & Export Actions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1 min-w-[280px]">
            <DateRangeFilter
              value={f.dateFilter}
              onChange={f.setDateFilter}
              selectedMonth={selectedMonth}
              modes={['month', 'year', 'custom', 'all']}
              showDateFieldSelector
            />
          </div>

          <ReportActionsBar
            username={username}
            periodLabel={f.periodLabel}
            filterSummary={f.filterSummary}
            scopedTransactions={table.sortedItems}
            categories={categories}
            contacts={contacts}
            companies={companies}
            selectedCompanyId={selectedCompanyId}
          />
        </div>

        <ReportFiltersBar
          categories={categories}
          contacts={contacts}
          typeFilter={f.typeFilter}
          setTypeFilter={f.setTypeFilter}
          statusFilter={f.statusFilter}
          setStatusFilter={f.setStatusFilter}
          categoryFilter={f.categoryFilter}
          setCategoryFilter={f.setCategoryFilter}
          contactFilter={f.contactFilter}
          setContactFilter={f.setContactFilter}
          paymentMethodFilter={f.paymentMethodFilter}
          setPaymentMethodFilter={f.setPaymentMethodFilter}
          search={f.search}
          setSearch={f.setSearch}
          hasExtraFilters={f.hasExtraFilters}
          resetFilters={f.resetFilters}
          filterSummary={f.filterSummary}
        />
      </div>

      {/* Period Summary Grid (4 essential KPIs — always 100% of filtered/sorted records) */}
      <ReportExecutiveKpis summary={f.summary} count={table.sortedItems.length} />

      {/* Detailed Report Table */}
      <ReportCategoryBreakdown
        periodLabel={f.periodLabel}
        scopedTransactions={table.paginatedItems}
        totalCount={table.totalItems}
        catMap={f.catMap}
        contactMap={f.contactMap}
        today={f.today}
        sortKey={table.sortKey}
        sortDirection={table.sortDirection}
        onSort={table.toggleSort}
        onOpenConsult={onOpenConsult}
      />

      {table.totalItems > 0 && (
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
      )}
    </div>
  );
};
