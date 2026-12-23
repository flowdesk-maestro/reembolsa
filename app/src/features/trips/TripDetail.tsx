import { useEffect, useState } from 'react'
import { ExpenseForm } from '../expenses/ExpenseForm'
import { ExpenseList } from '../expenses/ExpenseList'
import { ExpenseSummary } from '../expenses/ExpenseSummary'
import { createExpense, deleteExpense, listExpenses, updateExpense } from '../expenses/expensesApi'
import type { Expense, ExpenseInput } from '../expenses/types'
import type { ExpenseExtractionResult } from '../receipts/types'
import { ReportPanel } from '../reports/ReportPanel'
import type { Trip } from './types'

type TripDetailProps = {
  trip: Trip
  onBack: () => void
}

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; expense: Expense }

function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function TripDetail({ trip, onBack }: TripDetailProps) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formState, setFormState] = useState<FormState>({ mode: 'closed' })
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    listExpenses(trip.id)
      .then((data) => {
        if (!cancelled) setExpenses(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Erro ao carregar as despesas.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [trip.id])

  const upsertExpense = (expense: Expense) => {
    setExpenses((current) => {
      const exists = current.some((existing) => existing.id === expense.id)
      const next = exists
        ? current.map((existing) => (existing.id === expense.id ? expense : existing))
        : [...current, expense]
      return next.sort((a, b) => b.expense_date.localeCompare(a.expense_date))
    })
  }

  const handleCreate = async (input: ExpenseInput) => {
    const expense = await createExpense(trip.id, input)
    upsertExpense(expense)
    setFormState({ mode: 'closed' })
  }

  const handleUpdate = async (id: string, input: ExpenseInput) => {
    const expense = await updateExpense(id, input)
    upsertExpense(expense)
    setFormState({ mode: 'closed' })
  }

  const handleDelete = async (expense: Expense) => {
    setDeleteError(null)
    try {
      await deleteExpense(expense.id)
      setExpenses((current) => current.filter((existing) => existing.id !== expense.id))
      if (formState.mode === 'edit' && formState.expense.id === expense.id) {
        setFormState({ mode: 'closed' })
      }
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Erro ao excluir a despesa.')
    }
  }

  const handleApplySuggestion = (expense: Expense, suggestion: ExpenseExtractionResult) => {
    setFormState({
      mode: 'edit',
      expense: {
        ...expense,
        establishment: suggestion.merchant_name ?? expense.establishment,
        expense_date: suggestion.document_date ?? expense.expense_date,
        amount: suggestion.total_amount ?? expense.amount,
        description: suggestion.description ?? expense.description,
        category: suggestion.suggested_category ?? expense.category,
      },
    })
  }

  return (
    <section className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="text-sm font-medium text-brand-700 hover:underline"
      >
        ← Voltar para viagens
      </button>

      <div className="ticket p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-ink-900">{trip.purpose}</h2>
            <p className="text-sm text-ink-500">
              {trip.client?.name ?? 'Cliente removido'} ·{' '}
              {trip.origin_city && trip.origin_state
                ? `${trip.origin_city}/${trip.origin_state} → `
                : ''}
              {trip.destination_city}/{trip.destination_state}
            </p>
            <p className="amount mt-1 text-xs text-ink-400">
              {formatDate(trip.start_date)}
              {trip.end_date ? ` — ${formatDate(trip.end_date)}` : ''}
            </p>
            {(trip.km_inicial != null || trip.km_final != null) && (
              <p className="amount text-xs text-ink-400">
                KM {trip.km_inicial ?? '—'} a {trip.km_final ?? '—'}
                {trip.km_inicial != null && trip.km_final != null
                  ? ` (${trip.km_final - trip.km_inicial} km)`
                  : ''}
              </p>
            )}
          </div>
          <span className={trip.status === 'open' ? 'stamp-open' : 'stamp-closed'}>
            {trip.status === 'open' ? 'Aberta' : 'Encerrada'}
          </span>
        </div>
      </div>

      <ExpenseSummary expenses={expenses} />

      <ReportPanel trip={trip} />

      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-ink-900">Despesas</h3>
        {formState.mode === 'closed' && trip.status === 'open' && (
          <button
            type="button"
            onClick={() => setFormState({ mode: 'create' })}
            className="btn-primary btn-sm"
          >
            Nova despesa
          </button>
        )}
      </div>

      {trip.status === 'closed' && formState.mode === 'closed' && (
        <p className="rounded-2xl border border-dashed border-ink-300 bg-paper/60 p-5 text-sm text-ink-500">
          Esta viagem está encerrada. Reabra-a na lista de viagens para registrar novas despesas.
        </p>
      )}

      {formState.mode === 'create' && (
        <ExpenseForm
          existingExpenses={expenses}
          onSubmit={handleCreate}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      )}
      {formState.mode === 'edit' && (
        <ExpenseForm
          existingExpenses={expenses}
          initialExpense={formState.expense}
          onSubmit={(input) => handleUpdate(formState.expense.id, input)}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      )}

      {loading && <p className="text-sm text-ink-500">Carregando despesas...</p>}
      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}
      {deleteError && (
        <p role="alert" className="text-sm text-red-600">
          {deleteError}
        </p>
      )}
      {!loading && !loadError && (
        <ExpenseList
          expenses={expenses}
          onEdit={(expense) => setFormState({ mode: 'edit', expense })}
          onDelete={handleDelete}
          onApplySuggestion={handleApplySuggestion}
        />
      )}
    </section>
  )
}
