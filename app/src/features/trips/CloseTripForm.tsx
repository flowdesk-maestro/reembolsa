import { useState, type FormEvent } from 'react'

type CloseTripFormProps = {
  onConfirm: (endDate: string) => Promise<void>
  onCancel: () => void
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function CloseTripForm({ onConfirm, onCancel }: CloseTripFormProps) {
  const [endDate, setEndDate] = useState(today())
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setErrorMessage(null)

    try {
      await onConfirm(endDate)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Erro ao encerrar a viagem.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-[20px] border border-amber-300/70 bg-amber-50/70 p-4"
    >
      <h3 className="text-base font-bold text-amber-900">Encerrar viagem</h3>
      <p className="text-sm text-amber-800">
        A viagem não aceitará novas despesas até ser reaberta.
      </p>

      <div>
        <label htmlFor="trip-end-date" className="field-label text-amber-900">
          Data de encerramento
        </label>
        <input
          id="trip-end-date"
          type="date"
          required
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
          className="w-full rounded-xl border border-amber-300 bg-paper px-3.5 py-2.5 text-sm text-ink-900 transition focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
        />
      </div>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Encerrando...' : 'Confirmar encerramento'}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  )
}
