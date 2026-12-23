import { computeTotals, formatCurrency } from './totals'
import type { Expense } from './types'

type ExpenseSummaryProps = {
  expenses: Expense[]
}

export function ExpenseSummary({ expenses }: ExpenseSummaryProps) {
  const { byCategory, grandTotal } = computeTotals(expenses)

  return (
    <div className="ticket p-4">
      <p className="text-sm text-ink-500">Total da viagem</p>
      <p className="amount text-3xl font-semibold text-brand-800">{formatCurrency(grandTotal)}</p>

      {byCategory.length > 0 && (
        <ul className="ticket-seam mt-4 space-y-2 pt-4">
          {byCategory.map(({ category, label, total }) => (
            <li key={category} className="ledger-row">
              <span className="ledger-label">{label}</span>
              <span className="ledger-fill" aria-hidden="true" />
              <span className="amount font-medium text-ink-900">{formatCurrency(total)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
