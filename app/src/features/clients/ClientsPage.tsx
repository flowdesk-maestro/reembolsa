import { useEffect, useState } from 'react'
import { ClientForm } from './ClientForm'
import { ClientList } from './ClientList'
import { createClient, deleteClient, listClients, updateClient } from './clientsApi'
import type { Client, ClientInput } from './types'

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; client: Client }

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [formState, setFormState] = useState<FormState>({ mode: 'closed' })

  useEffect(() => {
    let cancelled = false

    listClients()
      .then((data) => {
        if (!cancelled) setClients(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : 'Erro ao carregar os clientes.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleCreate = async (input: ClientInput) => {
    const client = await createClient(input)
    setClients((current) =>
      [...current, client].sort((a, b) => a.name.localeCompare(b.name)),
    )
    setFormState({ mode: 'closed' })
  }

  const handleUpdate = async (id: string, input: ClientInput) => {
    const client = await updateClient(id, input)
    setClients((current) =>
      current
        .map((existing) => (existing.id === id ? client : existing))
        .sort((a, b) => a.name.localeCompare(b.name)),
    )
    setFormState({ mode: 'closed' })
  }

  const handleDelete = async (client: Client) => {
    setActionError(null)
    try {
      await deleteClient(client.id)
      setClients((current) => current.filter((existing) => existing.id !== client.id))
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Erro ao excluir o cliente.')
    }
  }

  return (
    <section aria-labelledby="clientes-titulo" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="clientes-titulo" className="text-base font-semibold text-ink-900">
          Clientes
        </h2>
        {formState.mode === 'closed' && (
          <button
            type="button"
            onClick={() => setFormState({ mode: 'create' })}
            className="btn-primary btn-sm"
          >
            Novo cliente
          </button>
        )}
      </div>

      {formState.mode === 'create' && (
        <ClientForm onSubmit={handleCreate} onCancel={() => setFormState({ mode: 'closed' })} />
      )}
      {formState.mode === 'edit' && (
        <ClientForm
          initialClient={formState.client}
          onSubmit={(input) => handleUpdate(formState.client.id, input)}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      )}

      {loading && <p className="text-sm text-ink-500">Carregando clientes...</p>}
      {loadError && (
        <p role="alert" className="text-sm text-red-600">
          {loadError}
        </p>
      )}
      {actionError && (
        <p role="alert" className="text-sm text-red-600">
          {actionError}
        </p>
      )}
      {!loading && !loadError && (
        <ClientList
          clients={clients}
          onEdit={(client) => setFormState({ mode: 'edit', client })}
          onDelete={handleDelete}
        />
      )}
    </section>
  )
}
