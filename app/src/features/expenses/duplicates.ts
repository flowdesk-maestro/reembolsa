import type { Expense, ExpenseInput } from './types'

export function findPossibleDuplicate(
  expenses: Expense[],
  input: ExpenseInput,
  excludeId?: string,
): Expense | null {
  return (
    expenses.find(
      (expense) =>
        expense.id !== excludeId &&
        expense.expense_date === input.expense_date &&
        expense.amount === input.amount,
    ) ?? null
  )
}
