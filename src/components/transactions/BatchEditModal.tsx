import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit2 } from 'lucide-react';
import type { Category, Company, Contact, Transaction } from '../../types';
import { Modal } from '../ui/Modal';

export interface BatchEditPatch {
  categoryId?: string;
  contactId?: string;
  companyId?: string;
}

export interface BatchEditModalProps {
  isOpen: boolean;
  transactions: Transaction[];
  categories: Category[];
  contacts: Contact[];
  companies?: Company[];
  onClose: () => void;
  onConfirm: (patch: BatchEditPatch) => void;
}

const SELECT_CLS =
  'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm min-h-[44px]';

export const BatchEditModal: React.FC<BatchEditModalProps> = ({
  isOpen,
  transactions,
  categories,
  contacts,
  companies = [],
  onClose,
  onConfirm,
}) => {
  const [categoryId, setCategoryId] = useState<string>('');
  const [contactId, setContactId] = useState<string>('');
  const [companyId, setCompanyId] = useState<string>('');
  const [confirming, setConfirming] = useState<boolean>(false);

  const count = transactions.length;
  const activeCompanies = useMemo(
    () => companies.filter((c) => c.status === 'active'),
    [companies]
  );

  const filteredCategories = useMemo(() => {
    const types = new Set(transactions.map((t) => t.type));
    if (types.size === 1) {
      const onlyType = transactions[0].type;
      return categories.filter((c) => c.type === 'both' || c.type === onlyType);
    }
    return categories;
  }, [categories, transactions]);

  const hasChanges = Boolean(categoryId || contactId || companyId);

  const changesSummary = useMemo(() => {
    const parts: string[] = [];
    if (categoryId) {
      const cat = categories.find((c) => c.id === categoryId);
      parts.push(`Categoria (${cat?.name || categoryId})`);
    }
    if (contactId) {
      const contact = contacts.find((c) => c.id === contactId);
      parts.push(`Contato (${contact?.name || contactId})`);
    }
    if (companyId) {
      const company = activeCompanies.find((c) => c.id === companyId);
      parts.push(`Empresa (${company?.tradeName || company?.legalName || companyId})`);
    }
    return parts.join(', ');
  }, [categoryId, contactId, companyId, categories, contacts, activeCompanies]);

  const handleConfirmApply = () => {
    const patch: BatchEditPatch = {};
    if (categoryId) patch.categoryId = categoryId;
    if (contactId) patch.contactId = contactId;
    if (companyId) patch.companyId = companyId;
    onConfirm(patch);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      icon={<Edit2 className="w-5 h-5" />}
      title="Editar em Lote"
      subtitle={`Editando ${count} lançamento(s) selecionado(s)`}
      footer={
        confirming ? (
          <>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] cursor-pointer"
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={handleConfirmApply}
              className="px-5 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors min-h-[44px] cursor-pointer"
            >
              Sim, Atualizar Lote
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!hasChanges}
              onClick={() => setConfirming(true)}
              className="px-5 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px] cursor-pointer"
            >
              Revisar e Aplicar
            </button>
          </>
        )
      }
    >
      {confirming ? (
        <div
          data-testid="batch-edit-confirm-card"
          className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-900 dark:text-amber-100 leading-relaxed">
            Você está prestes a atualizar <strong>{changesSummary}</strong> em{' '}
            <strong>{count} lançamento(s) selecionado(s)</strong>. É isso mesmo que deseja fazer?
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Selecione apenas os campos que deseja alterar. Os campos mantidos em{' '}
            <strong>— Não alterar —</strong> preservarão os valores atuais de cada lançamento.
          </p>

          <div>
            <label htmlFor="batch-edit-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nova Categoria
            </label>
            <select
              id="batch-edit-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="">— Não alterar —</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="batch-edit-contact" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Novo Contato (PF/PJ)
            </label>
            <select
              id="batch-edit-contact"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="">— Não alterar —</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.personType}] {c.name}
                </option>
              ))}
            </select>
          </div>

          {activeCompanies.length > 0 && (
            <div>
              <label htmlFor="batch-edit-company" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nova Empresa
              </label>
              <select
                id="batch-edit-company"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className={SELECT_CLS}
              >
                <option value="">— Não alterar —</option>
                {activeCompanies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.tradeName || c.legalName} {c.isDefault ? '(Padrão)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
