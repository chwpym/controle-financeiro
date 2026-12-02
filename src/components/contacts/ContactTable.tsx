import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, Users } from 'lucide-react';
import type { SortDirection } from '../../hooks/useTableSortAndPagination';
import type { Contact, Transaction } from '../../types';
import { ContactCardList } from './ContactCardList';

export type ContactSortKey = 'name' | 'personType' | 'document' | 'city';

interface ContactTableProps {
  contacts: Contact[];
  contactTxMap: Map<string, Transaction[]>;
  search: string;
  sortKey?: ContactSortKey | null;
  sortDirection?: SortDirection;
  onSort?: (key: ContactSortKey) => void;
  onOpenNew: () => void;
  onInspect: (c: Contact) => void;
  onEdit: (c: Contact) => void;
  onDelete: (id: string) => void;
}

const SORT_COLUMNS: { key: ContactSortKey; label: string }[] = [
  { key: 'name', label: 'Nome / Razão Social' },
  { key: 'personType', label: 'Tipo' },
  { key: 'document', label: 'Documento' },
  { key: 'city', label: 'Cidade/UF' },
];

export const ContactTable: React.FC<ContactTableProps> = ({
  contacts,
  contactTxMap,
  search,
  sortKey = null,
  sortDirection = 'asc',
  onSort,
  onOpenNew,
  onInspect,
  onEdit,
  onDelete,
}) => {
  return (
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
        {contacts.length > 0 && onSort && (
          <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span className="text-slate-400 dark:text-slate-500">Ordenar por:</span>
            {SORT_COLUMNS.map((col) => {
              const isActive = sortKey === col.key;
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => onSort(col.key)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer ${
                    isActive ? 'text-teal-700 dark:text-teal-400' : ''
                  }`}
                >
                  <span>{col.label}</span>
                  {!isActive ? (
                    <ArrowUpDown className="w-3.5 h-3.5 opacity-40" aria-hidden="true" />
                  ) : sortDirection === 'asc' ? (
                    <ArrowUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  ) : (
                    <ArrowDown className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}
        {contacts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <Users className="w-6 h-6" />
            </div>
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Nenhum contato encontrado
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {search
                ? 'Nenhum resultado corresponde aos termos da pesquisa.'
                : 'Você ainda não cadastrou nenhum cliente ou fornecedor.'}
            </p>
            {!search && (
              <button
                type="button"
                onClick={onOpenNew}
                className="mt-2 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Cadastrar primeiro contato
              </button>
            )}
          </div>
        ) : (
          <ContactCardList
            contacts={contacts}
            contactTxMap={contactTxMap}
            onInspect={onInspect}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
      </div>
  );
};
