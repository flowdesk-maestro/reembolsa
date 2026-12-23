import { useState, type FormEvent } from 'react'
import { findPossibleDuplicate } from './duplicates'
import { formatCurrency } from './totals'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  DESPESAS_DIVERSAS_CATEGORIES,
  type Expense,
  type ExpenseInput,
} from './types'

const TRIP_CATEGORIES = CATEGORY_ORDER.filter(
  (category) => !DESPESAS_DIVERSAS_CATEGORIES.includes(category),
)

type ExpenseFormProps = {
  existingExpenses: Expense[]
  initialExpense?: Expense | null
  onSubmit: (input: ExpenseInput) => Promise<void>
  onCancel: () => void
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function ExpenseForm({
  existingExpenses,
  initialExpense,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const [category, setCategory] = useState(initialExpense?.category ?? CATEGORY_ORDER[0])
  const [establishment, setEstablishment] = useState(initialExpense?.establishment ?? '')
  const [expenseDate, setExpenseDate] = useState(initialExpense?.expense_date ?? today())
  const [amount, setAmount] = useState(initialExpense ? String(initialExpense.amount) : '')
  const [description, setDescription] = useState(initialExpense?.description ?? '')
  const [notes, setNotes] = useState(initialExpense?.notes ?? '')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [duplicateWarning, setDuplicateWarning] = useState<Expense | null>(null)
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false)

  const isEditing = Boolean(initialExpense)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    if (expenseDate > today()) {
      setErrorMessage('A data da despesa não pode ser no futuro.')
      return
    }

    const input: ExpenseInput = {
      category,
      establishment: establishment.trim(),
      expense_date: expenseDate,
      amount: Number(amount),
      description: description.trim() || null,
      notes: notes.trim() || null,
    }

    if (!duplicateAcknowledged) {
      const duplicate = findPossibleDuplicate(existingExpenses, input, initialExpense?.id)
      if (duplicate) {
        setDuplicateWarning(duplicate)
        setDuplicateAcknowledged(true)
        return
      }
    }

    setSaving(true)
    try {
      await onSubmit(input)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Erro ao salvar a despesa.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 ticket p-4"
    >
      <h3 className="text-base font-bold text-ink-900">
        {isEditing ? 'Editar despesa' : 'Nova despesa'}
      </h3>

      <div>
        <label htmlFor="expense-category" className="field-label">
          Categoria
        </label>
        <select
          id="expense-category"
          required
          value={category}
          onChange={(event) => {
            setCategory(event.target.value as typeof category)
            setDuplicateAcknowledged(false)
            setDuplicateWarning(null)
          }}
          className="field-input"
        >
          <optgroup label="Despesas da viagem">
            {TRIP_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </optgroup>
          <optgroup label="Despesas diversas">
            {DESPESAS_DIVERSAS_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div>
        <label htmlFor="expense-establishment" className="field-label">
          Estabelecimento
        </label>
        <input
          id="expense-establishment"
          type="text"
          required
          value={establishment}
          onChange={(event) => setEstablishment(event.target.value)}
          className="field-input"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="expense-date" className="field-label">
            Data
          </label>
          <input
            id="expense-date"
            type="date"
            required
            max={today()}
            value={expenseDate}
            onChange={(event) => {
              setExpenseDate(event.target.value)
              setDuplicateAcknowledged(false)
              setDuplicateWarning(null)
            }}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="expense-amount" className="field-label">
            Valor (R$)
          </label>
          <input
            id="expense-amount"
            type="number"
            required
            min="0"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value)
              setDuplicateAcknowledged(false)
              setDuplicateWarning(null)
            }}
            className="field-input"
          />
        </div>
      </div>

      <div>
        <label htmlFor="expense-description" className="field-label">
          Descrição (opcional)
        </label>
        <input
          id="expense-description"
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="field-input"
        />
      </div>

      <div>
        <label htmlFor="expense-notes" className="field-label">
          Observações (opcional)
        </label>
        <textarea
          id="expense-notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="field-input"
        />
      </div>

      {duplicateWarning && (
        <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Possível despesa duplicada: já existe um lançamento de{' '}
          {formatCurrency(duplicateWarning.amount)} em{' '}
          {duplicateWarning.expense_date.split('-').reverse().join('/')} (
          {duplicateWarning.establishment}). Clique novamente para salvar assim mesmo.
        </p>
      )}

      {errorMessage && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="btn-primary flex-1"
        >
          {saving
            ? 'Salvando...'
            : duplicateWarning
              ? 'Salvar assim mesmo'
              : isEditing
                ? 'Salvar alterações'
                : 'Adicionar despesa'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="btn-secondary"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
