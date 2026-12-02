import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Category, Company, Contact, Transaction } from '../../../types';
import { BatchEditModal } from '../BatchEditModal';
import { TransactionModal } from '../../TransactionModal';

const NOW = '2026-01-01T00:00:00.000Z';

const mockCategories: Category[] = [
  { id: 'cat-1', userId: 'u1', name: 'Aluguel', type: 'payable', color: '#0f766e', createdAt: NOW, updatedAt: NOW },
  { id: 'cat-2', userId: 'u1', name: 'Energia', type: 'payable', color: '#0284c7', createdAt: NOW, updatedAt: NOW },
  { id: 'cat-3', userId: 'u1', name: 'Vendas', type: 'receivable', color: '#16a34a', createdAt: NOW, updatedAt: NOW },
];

const mockContacts: Contact[] = [
  {
    id: 'ct-1',
    userId: 'u1',
    personType: 'PJ',
    kind: 'supplier',
    name: 'Imobiliária Central',
    tradeName: 'Imobiliária Central',
    document: '12345678000199',
    email: '',
    phone: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'ct-2',
    userId: 'u1',
    personType: 'PJ',
    kind: 'supplier',
    name: 'Fornecedor Energia',
    tradeName: 'Fornecedor Energia',
    document: '98765432000111',
    email: '',
    phone: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const mockCompanies: Company[] = [
  {
    id: 'comp-1',
    userId: 'u1',
    legalName: 'Empresa Matriz Ltda',
    tradeName: 'Matriz',
    document: '11222333000144',
    stateRegistration: '',
    municipalRegistration: '',
    status: 'active',
    email: '',
    phone: '',
    whatsapp: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    logoDataUrl: '',
    color: '#0f766e',
    isDefault: true,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    userId: 'u1',
    companyId: 'comp-1',
    type: 'payable',
    description: 'ALUGUEL',
    amountCents: 150000,
    discountCents: 0,
    interestCents: 0,
    dueDate: '2026-05-10',
    status: 'pending',
    paidAt: null,
    paymentMethod: '',
    categoryId: 'cat-1',
    contactId: 'ct-1',
    documentNumber: '',
    issueDate: null,
    installmentGroupId: null,
    installmentNumber: 1,
    installmentTotal: 1,
    isRecurring: true,
    recurrenceInterval: 'monthly',
    source: 'manual',
    notes: '',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('BatchEditModal (Etapa 13.2)', () => {
  it('desabilita Revisar e Aplicar até que um campo mude, exige confirmação explícita e envia apenas os campos alterados', () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const selected = [makeTx({ id: 'tx-1' }), makeTx({ id: 'tx-2', dueDate: '2026-06-10' })];

    render(
      <BatchEditModal
        isOpen
        transactions={selected}
        categories={mockCategories}
        contacts={mockContacts}
        companies={mockCompanies}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    const reviewBtn = screen.getByRole('button', { name: 'Revisar e Aplicar' });
    expect(reviewBtn).toBeDisabled();

    // Seleciona apenas Nova Categoria
    fireEvent.change(screen.getByLabelText('Nova Categoria'), { target: { value: 'cat-2' } });
    expect(reviewBtn).not.toBeDisabled();

    // Clica em Revisar e Aplicar -> deve exibir confirmação explícita sem chamar onConfirm ainda
    fireEvent.click(reviewBtn);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByTestId('batch-edit-confirm-card')).toHaveTextContent(
      /Você está prestes a atualizar Categoria \(Energia\) em 2 lançamento\(s\) selecionado\(s\)/
    );

    // Confirma o lote
    fireEvent.click(screen.getByRole('button', { name: 'Sim, Atualizar Lote' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith({ categoryId: 'cat-2' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('TransactionModal — Propagação em Recorrências com Confirmação Explícita (Etapa 13.2)', () => {
  const recurringSeries: Transaction[] = [
    makeTx({ id: 'rec-1', dueDate: '2026-05-10', status: 'pending' }),
    makeTx({ id: 'rec-2', dueDate: '2026-06-10', status: 'pending' }),
    makeTx({ id: 'rec-3', dueDate: '2026-07-10', status: 'pending' }),
    makeTx({ id: 'rec-4', dueDate: '2026-04-10', status: 'settled' }), // já paga -> não entra na contagem
  ];

  it('detecta recorrências pendentes e salva apenas 1 quando o checkbox é desmarcado', () => {
    const onUpdateSingle = vi.fn();
    const onClose = vi.fn();

    render(
      <TransactionModal
        userId="u1"
        editingTransaction={recurringSeries[0]}
        transactions={recurringSeries}
        categories={mockCategories}
        contacts={mockContacts}
        companies={mockCompanies}
        onClose={onClose}
        onSaveBatch={vi.fn()}
        onUpdateSingle={onUpdateSingle}
      />
    );

    // Antes de alterar Categoria ou Contato, checkbox não aparece
    expect(screen.queryByTestId('tx-propagate-group-checkbox')).not.toBeInTheDocument();

    // Altera Categoria
    const selects = screen.getAllByRole('combobox');
    const categorySelect = selects.find((el) => el.innerHTML.includes('Sem categoria'))!;
    fireEvent.change(categorySelect, { target: { value: 'cat-2' } });

    const checkbox = screen.getByTestId('tx-propagate-group-checkbox');
    expect(checkbox).toBeChecked();
    expect(screen.getByTestId('tx-propagate-group-checkbox-label')).toHaveTextContent(
      'Replicar nova Categoria/Contato para os demais 2 lançamento(s) pendente(s) desta série'
    );

    // Desmarca checkbox e salva -> deve salvar diretamente só 1 sem confirmação extra
    fireEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.queryByTestId('tx-propagate-confirm-card')).not.toBeInTheDocument();
    expect(onUpdateSingle).toHaveBeenCalledTimes(1);
    expect(onUpdateSingle).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'rec-1', categoryId: 'cat-2' }),
      { propagateGroupMetadata: false }
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('exige confirmação explícita quando o checkbox de replicar está marcado', () => {
    const onUpdateSingle = vi.fn();
    const onClose = vi.fn();

    render(
      <TransactionModal
        userId="u1"
        editingTransaction={recurringSeries[0]}
        transactions={recurringSeries}
        categories={mockCategories}
        contacts={mockContacts}
        companies={mockCompanies}
        onClose={onClose}
        onSaveBatch={vi.fn()}
        onUpdateSingle={onUpdateSingle}
      />
    );

    const selects = screen.getAllByRole('combobox');
    const categorySelect = selects.find((el) => el.innerHTML.includes('Sem categoria'))!;
    fireEvent.change(categorySelect, { target: { value: 'cat-2' } });

    // Mantém checkbox marcado e clica em Salvar
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    // Deve interceptar e exibir confirmação explícita
    expect(onUpdateSingle).not.toHaveBeenCalled();
    expect(screen.getByTestId('tx-propagate-confirm-card')).toHaveTextContent(
      /Você está prestes a replicar esta alteração para 3 lançamentos pendentes \(este \+ 2 da mesma série\)/
    );

    // Confirma replicação
    fireEvent.click(screen.getByRole('button', { name: 'Sim, Atualizar Todos' }));
    expect(onUpdateSingle).toHaveBeenCalledTimes(1);
    expect(onUpdateSingle).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'rec-1', categoryId: 'cat-2' }),
      { propagateGroupMetadata: true }
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
