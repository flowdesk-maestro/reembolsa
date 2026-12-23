import { describe, expect, it } from 'vitest'
import { computeTotals, formatCurrency } from './totals'
import type { Expense } from './types'

function makeExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 'id',
    trip_id: 'trip-1',
    establishment: 'Estabelecimento',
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

describe('computeTotals', () => {
  it('soma o total geral e por categoria', () => {
    const { byCategory, grandTotal } = computeTotals([
      makeExpense({ category: 'combustivel', amount: 100 }),
      makeExpense({ category: 'combustivel', amount: 50 }),
      makeExpense({ category: 'alimentacao', amount: 30 }),
    ])

    expect(grandTotal).toBe(180)
    expect(byCategory.find((c) => c.category === 'combustivel')?.total).toBe(150)
    expect(byCategory.find((c) => c.category === 'alimentacao')?.total).toBe(30)
  })

  it('devolve lista e total vazios sem despesas', () => {
    const { byCategory, grandTotal } = computeTotals([])
    expect(byCategory).toEqual([])
    expect(grandTotal).toBe(0)
  })

  it('mantém a ordem definida em CATEGORY_ORDER', () => {
    const { byCategory } = computeTotals([
      makeExpense({ category: 'outros', amount: 1 }),
      makeExpense({ category: 'alimentacao', amount: 1 }),
    ])
    expect(byCategory.map((c) => c.category)).toEqual(['alimentacao', 'outros'])
  })
})

describe('formatCurrency', () => {
  it('formata em reais (BRL)', () => {
    expect(formatCurrency(1234.5)).toContain('1.234,50')
  })
})
