import { useEffect, useState } from 'react'
import { CATEGORY_LABELS, CATEGORY_ORDER } from '../expenses/types'
import { deleteAdminRecord, fetchAdminUserDetail, updateAdminRecord } from './adminApi'
import { ConfirmButton } from '../../components/ConfirmButton'
import type { AdminClient, AdminExpense, AdminTrip, AdminUserDetail as Detail } from './types'

function ClientRow({ client, onChanged }: { client: AdminClient; onChanged: () => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(client.name)
  const [email, setEmail] = useState(client.email)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-2 rounded-lg border border-ink-200 p-2 text-sm">
        <span>
          {client.name} <span className="text-ink-400">· {client.email}</span>
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-dim"
          >
            Editar
          </button>
          <ConfirmButton
            label="Excluir"
            confirmLabel="Confirmar"
            onConfirm={() => deleteAdminRecord('clients', client.id).then(onChanged)}
          />
        </span>
      </li>
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateAdminRecord('clients', client.id, { name, email })
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="space-y-2 rounded-lg border border-brand-300 bg-brand-50 p-2 text-sm">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
        placeholder="Nome"
      />
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
        placeholder="E-mail"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
        >
          Salvar
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs"
        >
          Cancelar
        </button>
      </div>
    </li>
  )
}

function TripRow({ trip, onChanged }: { trip: AdminTrip; onChanged: () => void }) {
  const [editing, setEditing] = useState(false)
  const [purpose, setPurpose] = useState(trip.purpose)
  const [destinationCity, setDestinationCity] = useState(trip.destination_city)
  const [destinationState, setDestinationState] = useState(trip.destination_state)
  const [status, setStatus] = useState(trip.status)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-2 rounded-lg border border-ink-200 p-2 text-sm">
        <span>
          {trip.purpose}{' '}
          <span className="text-ink-400">
            · {trip.destination_city}/{trip.destination_state} ·
          </span>{' '}
          {trip.status === 'open' ? 'Aberta' : 'Encerrada'}
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-dim"
          >
            Editar
          </button>
          <ConfirmButton
            label="Excluir"
            confirmLabel="Confirmar"
            onConfirm={() => deleteAdminRecord('trips', trip.id).then(onChanged)}
          />
        </span>
      </li>
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateAdminRecord('trips', trip.id, {
        purpose,
        destination_city: destinationCity,
        destination_state: destinationState,
        status,
      })
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="space-y-2 rounded-lg border border-brand-300 bg-brand-50 p-2 text-sm">
      <input
        value={purpose}
        onChange={(e) => setPurpose(e.target.value)}
        className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
        placeholder="Finalidade"
      />
      <div className="flex gap-2">
        <input
          value={destinationCity}
          onChange={(e) => setDestinationCity(e.target.value)}
          className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
          placeholder="Cidade"
        />
        <input
          value={destinationState}
          onChange={(e) => setDestinationState(e.target.value)}
          className="w-16 rounded border border-ink-300 px-2 py-1 text-sm"
          placeholder="UF"
        />
      </div>
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as 'open' | 'closed')}
        className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
      >
        <option value="open">Aberta</option>
        <option value="closed">Encerrada</option>
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
        >
          Salvar
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs"
        >
          Cancelar
        </button>
      </div>
    </li>
  )
}

function ExpenseRow({ expense, onChanged }: { expense: AdminExpense; onChanged: () => void }) {
  const [editing, setEditing] = useState(false)
  const [establishment, setEstablishment] = useState(expense.establishment)
  const [amount, setAmount] = useState(String(expense.amount))
  const [category, setCategory] = useState(expense.category)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!editing) {
    return (
      <li className="flex items-center justify-between gap-2 rounded-lg border border-ink-200 p-2 text-sm">
        <span>
          {expense.establishment}{' '}
          <span className="text-ink-400">
            · {CATEGORY_LABELS[expense.category as keyof typeof CATEGORY_LABELS] ?? expense.category} ·{' '}
            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: expense.currency }).format(
              expense.amount,
            )}
          </span>
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-paper-dim"
          >
            Editar
          </button>
          <ConfirmButton
            label="Excluir"
            confirmLabel="Confirmar"
            onConfirm={() => deleteAdminRecord('expenses', expense.id).then(onChanged)}
          />
        </span>
      </li>
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await updateAdminRecord('expenses', expense.id, {
        establishment,
        amount: Number(amount),
        category,
      })
      setEditing(false)
      onChanged()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="space-y-2 rounded-lg border border-brand-300 bg-brand-50 p-2 text-sm">
      <input
        value={establishment}
        onChange={(e) => setEstablishment(e.target.value)}
        className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
        placeholder="Estabelecimento"
      />
      <div className="flex gap-2">
        <input
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
          placeholder="Valor"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded border border-ink-300 px-2 py-1 text-sm"
        >
          {CATEGORY_ORDER.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-60"
        >
          Salvar
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-ink-300 px-2.5 py-1 text-xs"
        >
          Cancelar
        </button>
      </div>
    </li>
  )
}

export function UserDetail({ userId }: { userId: string }) {
  const [detail, setDetail] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchAdminUserDetail(userId)
      .then((data) => {
        if (!cancelled) setDetail(data)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, reloadToken])

  const reload = () => setReloadToken((n) => n + 1)

  if (loading) return <p className="text-sm text-ink-500">Carregando...</p>
  if (error)
    return (
      <p role="alert" className="text-sm text-red-600">
        {error}
      </p>
    )
  if (!detail) return null

  return (
    <div className="space-y-4 rounded-lg border border-ink-200 bg-paper-dim p-3">
      <div>
        <h4 className="text-sm font-semibold text-ink-700">
          Clientes ({detail.clients.length})
        </h4>
        <ul className="mt-2 space-y-2">
          {detail.clients.map((client) => (
            <ClientRow key={client.id} client={client} onChanged={reload} />
          ))}
          {detail.clients.length === 0 && (
            <li className="text-xs text-ink-400">Nenhum cliente.</li>
          )}
        </ul>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-ink-700">Viagens ({detail.trips.length})</h4>
        <ul className="mt-2 space-y-2">
          {detail.trips.map((trip) => (
            <TripRow key={trip.id} trip={trip} onChanged={reload} />
          ))}
          {detail.trips.length === 0 && <li className="text-xs text-ink-400">Nenhuma viagem.</li>}
        </ul>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-ink-700">
          Despesas ({detail.expenses.length})
        </h4>
        <ul className="mt-2 space-y-2">
          {detail.expenses.map((expense) => (
            <ExpenseRow key={expense.id} expense={expense} onChanged={reload} />
          ))}
          {detail.expenses.length === 0 && (
            <li className="text-xs text-ink-400">Nenhuma despesa.</li>
          )}
        </ul>
      </div>
    </div>
  )
}
