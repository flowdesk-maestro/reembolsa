import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { ReceiptManager } from '../receipts/ReceiptManager'
import type { ExpenseExtractionResult } from '../receipts/types'
import { CATEGORY_LABELS, type Expense } from './types'
import { formatCurrency } from './totals'

type ExpenseListProps = {
  expenses: Expense[]
  onEdit: (expense: Expense) => void
  onDelete: (expense: Expense) => void
  onApplySuggestion: (expense: Expense, suggestion: ExpenseExtractionResult) => void
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function ExpenseList({ expenses, onEdit, onDelete, onApplySuggestion }: ExpenseListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (expenses.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-300 bg-paper/60 p-5 text-sm text-ink-500">
        Nenhuma despesa registrada ainda.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {expenses.map((expense) => (
        <li
          key={expense.id}
          className="ticket p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-ink-900">
                {expense.establishment}
              </p>
              <p className="truncate text-sm text-ink-500">
                {CATEGORY_LABELS[expense.category]} ·{' '}
                <span className="amount">{formatDate(expense.expense_date)}</span>
              </p>
              {expense.description && (
                <p className="truncate text-xs text-ink-400">{expense.description}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="amount text-base font-semibold text-ink-900">
                {formatCurrency(expense.amount)}
              </span>
              <button
                type="button"
                onClick={() => onEdit(expense)}
                className="btn-secondary btn-sm"
              >
                Editar
              </button>
              <ConfirmButton
                label="Excluir"
                confirmLabel="Confirmar?"
                onConfirm={() => onDelete(expense)}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpandedId(expandedId === expense.id ? null : expense.id)}
            aria-expanded={expandedId === expense.id}
            className="mt-2 text-xs font-medium text-brand-700 hover:underline"
          >
            {expandedId === expense.id ? 'Ocultar comprovantes' : 'Comprovantes'}
          </button>

          {expandedId === expense.id && (
            <ReceiptManager expense={expense} onApplySuggestion={onApplySuggestion} />
          )}
        </li>
      ))}
    </ul>
  )
}
