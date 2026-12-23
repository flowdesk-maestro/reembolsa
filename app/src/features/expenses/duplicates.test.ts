import { describe, expect, it } from 'vitest'
import { findPossibleDuplicate } from './duplicates'
import type { Expense, ExpenseInput } from './types'

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 'existing-id',
    trip_id: 'trip-1',
    establishment: 'Posto Ipiranga',
    expense_date: '2026-12-01',
    amount: 100,
    currency: 'BRL',
    description: null,
    category: 'combustivel',
    notes: null,
    confirmed: false,
    created_at: '',
    updated_at: '',
    ...overrides,
  }
}

function makeInput(overrides: Partial<ExpenseInput> = {}): ExpenseInput {
  return {
    establishment: 'Posto Ipiranga',
    expense_date: '2026-12-01',
    amount: 100,
    description: null,
    category: 'combustivel',
    notes: null,
    ...overrides,
  }
}

describe('findPossibleDuplicate', () => {
  it('encontra uma despesa com mesma data e valor', () => {
    const existing = makeExpense()
    const duplicate = findPossibleDuplicate([existing], makeInput())
    expect(duplicate).toBe(existing)
  })

  it('não considera duplicada uma despesa com data diferente', () => {
    const existing = makeExpense({ expense_date: '2026-12-02' })
    const duplicate = findPossibleDuplicate([existing], makeInput())
    expect(duplicate).toBeNull()
  })

  it('não considera duplicada uma despesa com valor diferente', () => {
    const existing = makeExpense({ amount: 50 })
    const duplicate = findPossibleDuplicate([existing], makeInput())
    expect(duplicate).toBeNull()
  })

  it('ignora a própria despesa ao editar (excludeId)', () => {
    const existing = makeExpense({ id: 'editing-id' })
    const duplicate = findPossibleDuplicate([existing], makeInput(), 'editing-id')
    expect(duplicate).toBeNull()
  })
})
