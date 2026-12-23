import { neon } from '../../lib/neonClient'
import type { Expense, ExpenseInput } from './types'

const EXPENSE_COLUMNS =
  'id, trip_id, establishment, expense_date, amount, currency, description, category, notes, confirmed, created_at, updated_at'

export async function listExpenses(tripId: string): Promise<Expense[]> {
  const { data, error } = await neon
    .from('expenses')
    .select(EXPENSE_COLUMNS)
    .eq('trip_id', tripId)
    .order('expense_date', { ascending: false })
    .returns<Expense[]>()

  if (error) throw error
  return data
}

export async function createExpense(tripId: string, input: ExpenseInput): Promise<Expense> {
  const { data, error } = await neon
    .from('expenses')
    .insert({ ...input, trip_id: tripId, confirmed: true })
    .select(EXPENSE_COLUMNS)
    .single()
    .returns<Expense>()

  if (error) throw error
  return data
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
  const { data, error } = await neon
    .from('expenses')
    .update(input)
    .eq('id', id)
    .select(EXPENSE_COLUMNS)
    .single()
    .returns<Expense>()

  if (error) throw error
  return data
}

export async function deleteExpense(id: string): Promise<void> {
  const { error } = await neon.from('expenses').delete().eq('id', id)
  if (error) throw error
}
