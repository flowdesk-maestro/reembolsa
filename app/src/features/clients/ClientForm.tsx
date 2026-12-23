import { useState, type FormEvent } from 'react'
import type { Client, ClientInput } from './types'

type ClientFormProps = {
  initialClient?: Client | null
  onSubmit: (input: ClientInput) => Promise<void>
  onCancel: () => void
}

export function ClientForm({ initialClient, onSubmit, onCancel }: ClientFormProps) {
  const [name, setName] = useState(initialClient?.name ?? '')
  const [email, setEmail] = useState(initialClient?.email ?? '')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isEditing = Boolean(initialClient)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setErrorMessage(null)

    try {
      await onSubmit({ name: name.trim(), email: email.trim() })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Erro ao salvar o cliente.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 ticket p-4"
    >
      <h2 className="text-base font-bold text-ink-900">
        {isEditing ? 'Editar cliente' : 'Novo cliente'}
      </h2>

      <div>
        <label htmlFor="client-name" className="field-label">
          Nome
        </label>
        <input
          id="client-name"
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="field-input"
        />
      </div>

      <div>
        <label htmlFor="client-email" className="field-label">
          E-mail
        </label>
        <input
          id="client-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="field-input"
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
          className="btn-primary flex-1"
        >
          {saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Adicionar cliente'}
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
