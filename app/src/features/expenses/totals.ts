import { CATEGORY_LABELS, CATEGORY_ORDER, type Expense, type ExpenseCategory } from './types'

export type CategoryTotal = {
  category: ExpenseCategory
  label: string
  total: number
}

export function computeTotals(expenses: Expense[]): {
  byCategory: CategoryTotal[]
  grandTotal: number
} {
  const totalsByCategory = new Map<ExpenseCategory, number>()

  for (const expense of expenses) {
    totalsByCategory.set(
      expense.category,
      (totalsByCategory.get(expense.category) ?? 0) + expense.amount,
    )
  }

  const byCategory = CATEGORY_ORDER.filter((category) => totalsByCategory.has(category)).map(
    (category) => ({
      category,
      label: CATEGORY_LABELS[category],
      total: totalsByCategory.get(category) ?? 0,
    }),
  )

  const grandTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  return { byCategory, grandTotal }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}
