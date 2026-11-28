/**
 * EN: Consolidated Batch Table for Multi-XML Import (Phase 11.1 / Phase 12).
 *     Displays all loaded XML files with fiscal status, operation badge (Payable/Receivable),
 *     quick contact registration (`+ Cadastrar`), installment count, total value, and actions
 *     without horizontal scroll on desktop/laptop screens (`>= 1024px`) and stacked cards on mobile.
 * PT: Tabela Consolidada para Importação em Massa Multi-XML (Fase 11.1 / Fase 12).
 *     Exibe todas as notas XML carregadas com status fiscal, tipo de operação, cadastro rápido
 *     de contato direto na linha (`+ Cadastrar`), parcelas, total e ações sem rolagem horizontal
 *     em notebooks/desktops e em cards empilhados no mobile.
 */

import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { Company } from '../../types';
import type { ComputedInvoiceSummary } from '../../hooks/useXmlImport';
import { formatBRL } from '../../utils/format';

export interface XmlBatchSummaryTableProps {
  summaries: ComputedInvoiceSummary[];
  companies: Company[];
  onToggleSelect: (entryId: string) => void;
  onInspectEntry: (entryId: string) => void;
  onRemoveEntry: (entryId: string) => void;
  onQuickCreateContact?: (entryId: string) => void;
  creatingContactEntryId?: string | null;
}

export const XmlBatchSummaryTable: React.FC<XmlBatchSummaryTableProps> = ({
  summaries,
  companies,
  onToggleSelect,
  onInspectEntry,
  onRemoveEntry,
  onQuickCreateContact,
  creatingContactEntryId = null,
}) => {
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  const getRowMeta = (summary: ComputedInvoiceSummary) => {
    const { entry, isBlockedByFiscalLock } = summary;
    const analysis = entry.analysis;
    const comp = entry.companyId ? companyMap.get(entry.companyId) : undefined;

    const invoiceLabel =
      analysis && analysis.kind !== 'generic'
        ? `${analysis.kind === 'nfe' ? 'NF-e' : 'NFS-e'} ${analysis.invoiceNumber || 'S/N'}`
        : entry.fileName;

    const partyLabel =
      analysis?.kind === 'nfe'
        ? entry.txType === 'receivable'
          ? analysis.customerName
          : analysis.supplierName
        : analysis?.kind === 'nfse'
          ? entry.txType === 'receivable'
            ? analysis.customerName
            : analysis.providerName
          : entry.fileName;

    const hasPartyData = Boolean(
      entry.detection?.counterpartyName ||
        entry.detection?.counterpartyDocument ||
        (analysis && analysis.kind !== 'generic' && partyLabel)
    );

    const canQuickCreateContact = Boolean(
      onQuickCreateContact &&
        !entry.error &&
        !isBlockedByFiscalLock &&
        !entry.contactId &&
        hasPartyData
    );

    return { comp, invoiceLabel, partyLabel, canQuickCreateContact };
  };

  return (
    <div className="space-y-2.5" data-testid="xml-batch-summary-table">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          Visão Consolidada do Lote ({summaries.length} arquivos XML)
        </span>
        <span>Clique em &ldquo;Conferir&rdquo; para ajustar parcelas ou descontos de uma nota</span>
      </div>

      {/* Desktop / Tablet Table (no horizontal scroll on >= 1024px) */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Lote de notas fiscais XML carregadas"
        className="hidden sm:block max-h-80 overflow-y-auto overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <tr>
              <th className="py-2.5 pl-3 pr-2 w-8">Inc.</th>
              <th className="py-2.5 px-2">Nota / Emitente</th>
              <th className="py-2.5 px-2">Operação & Empresa</th>
              <th className="py-2.5 px-2 text-center">Parc.</th>
              <th className="py-2.5 px-2 text-right">Total</th>
              <th className="py-2.5 pl-2 pr-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {summaries.map((summary) => {
              const { entry, selectedItems, installmentsTotalCents, adjustmentType, isBlockedByFiscalLock } =
                summary;
              const { comp, invoiceLabel, partyLabel, canQuickCreateContact } = getRowMeta(summary);
              const isCreatingThis = creatingContactEntryId === entry.id;

              return (
                <tr
                  key={entry.id}
                  className={`transition-colors ${
                    entry.error
                      ? 'bg-red-50/50 dark:bg-red-950/20'
                      : entry.selectedForBatch
                        ? 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                        : 'opacity-50 bg-slate-50/50 dark:bg-slate-950/30'
                  }`}
                >
                  <td className="py-2.5 pl-3 pr-2 align-middle">
                    <input
                      type="checkbox"
                      disabled={Boolean(entry.error || isBlockedByFiscalLock)}
                      checked={Boolean(entry.selectedForBatch && !entry.error && !isBlockedByFiscalLock)}
                      onChange={() => onToggleSelect(entry.id)}
                      aria-label={`Incluir ${entry.fileName} no lote`}
                      className="rounded border-slate-300 text-teal-700 w-4 h-4 cursor-pointer disabled:opacity-40"
                    />
                  </td>

                  <td className="py-2.5 px-2 align-middle max-w-[200px] lg:max-w-[260px]">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {invoiceLabel}
                    </div>
                    {entry.error ? (
                      <div className="text-[11px] text-red-600 dark:text-red-400 flex items-center gap-1 mt-0.5">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[180px] lg:max-w-[240px]">{entry.error}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px] lg:max-w-[240px]"
                          title={partyLabel}
                        >
                          {partyLabel}
                        </span>
                        {canQuickCreateContact && (
                          <button
                            type="button"
                            disabled={Boolean(creatingContactEntryId)}
                            onClick={() => onQuickCreateContact?.(entry.id)}
                            data-testid={`xml-batch-quick-contact-${entry.id}`}
                            title="Cadastrar contato e vincular automaticamente em todas as notas com o mesmo CNPJ/CPF"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px] font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                          >
                            {isCreatingThis ? (
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            ) : (
                              <UserPlus className="w-2.5 h-2.5" />
                            )}
                            <span>+ Cadastrar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-2 align-middle">
                    {!entry.error && (
                      <div className="space-y-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            entry.txType === 'receivable'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                          }`}
                        >
                          {entry.txType === 'receivable' ? 'A Receber' : 'A Pagar'}
                        </span>
                        <div className="text-[11px] flex items-center gap-1">
                          {isBlockedByFiscalLock ? (
                            <span className="text-rose-700 dark:text-rose-400 font-semibold inline-flex items-center gap-1">
                              <ShieldAlert className="w-3 h-3 shrink-0" /> Não reconhecida
                            </span>
                          ) : comp ? (
                            <span
                              className="text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 truncate max-w-[140px]"
                              title={comp.tradeName || comp.legalName}
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{comp.tradeName || comp.legalName}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400">Geral</span>
                          )}
                        </div>
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-2 align-middle text-center font-mono-tabular whitespace-nowrap">
                    {entry.error ? '—' : `${selectedItems.length}x`}
                  </td>

                  <td className="py-2.5 px-2 align-middle text-right font-mono-tabular whitespace-nowrap">
                    {entry.error ? (
                      '—'
                    ) : (
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {formatBRL(installmentsTotalCents)}
                        </div>
                        {adjustmentType !== 'exact' && (
                          <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            {adjustmentType === 'positive' ? '+ Acréscimo' : '- Abatimento'}
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 pl-2 pr-3 align-middle text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      {!entry.error && (
                        <button
                          type="button"
                          onClick={() => onInspectEntry(entry.id)}
                          data-testid={`xml-batch-inspect-${entry.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:border-teal-600 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Conferir</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveEntry(entry.id)}
                        aria-label={`Remover ${entry.fileName}`}
                        title="Remover arquivo do lote"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< 640px) */}
      <div className="sm:hidden space-y-2 max-h-80 overflow-y-auto">
        {summaries.map((summary) => {
          const { entry, selectedItems, installmentsTotalCents, isBlockedByFiscalLock } = summary;
          const { comp, invoiceLabel, partyLabel, canQuickCreateContact } = getRowMeta(summary);
          const isCreatingThis = creatingContactEntryId === entry.id;

          return (
            <div
              key={entry.id}
              className={`rounded-xl border p-3 space-y-2 text-xs ${
                entry.error
                  ? 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <input
                    type="checkbox"
                    disabled={Boolean(entry.error || isBlockedByFiscalLock)}
                    checked={Boolean(entry.selectedForBatch && !entry.error && !isBlockedByFiscalLock)}
                    onChange={() => onToggleSelect(entry.id)}
                    aria-label={`Incluir ${entry.fileName} no lote`}
                    className="mt-0.5 rounded border-slate-300 text-teal-700 w-4 h-4 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white truncate">
                      {invoiceLabel}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={partyLabel}>
                      {entry.error || partyLabel}
                    </div>
                  </div>
                </div>
                {!entry.error && (
                  <div className="text-right shrink-0 font-mono-tabular">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {formatBRL(installmentsTotalCents)}
                    </div>
                    <div className="text-[10px] text-slate-500">{selectedItems.length}x</div>
                  </div>
                )}
              </div>

              {!entry.error && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                        entry.txType === 'receivable'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                      }`}
                    >
                      {entry.txType === 'receivable' ? 'A Receber' : 'A Pagar'}
                    </span>
                    {comp && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                        {comp.tradeName || comp.legalName}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {canQuickCreateContact && (
                      <button
                        type="button"
                        disabled={Boolean(creatingContactEntryId)}
                        onClick={() => onQuickCreateContact?.(entry.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[11px] font-semibold cursor-pointer"
                      >
                        {isCreatingThis ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <UserPlus className="w-3 h-3" />
                        )}
                        <span>+ Cadastrar</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectEntry(entry.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Conferir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveEntry(entry.id)}
                      aria-label={`Remover ${entry.fileName}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
