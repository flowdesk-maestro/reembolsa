import { ConfirmButton } from '../../components/ConfirmButton'
import type { Client } from './types'

type ClientListProps = {
  clients: Client[]
  onEdit: (client: Client) => void
  onDelete: (client: Client) => void
}

export function ClientList({ clients, onEdit, onDelete }: ClientListProps) {
  if (clients.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-300 bg-paper/60 p-5 text-sm text-ink-500">
        Nenhum cliente cadastrado ainda.
      </p>
    )
  }

  return (
    <ul className="space-y-2">
      {clients.map((client) => (
        <li
          key={client.id}
          className="ticket flex items-center justify-between gap-3 p-4"
        >
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-ink-900">{client.name}</p>
            <p className="truncate text-sm text-ink-500">{client.email}</p>
          </div>
          <span className="flex shrink-0 gap-2">
            <button type="button" onClick={() => onEdit(client)} className="btn-secondary btn-sm">
              Editar
            </button>
            <ConfirmButton
              label="Excluir"
              confirmLabel="Confirmar exclusão"
              onConfirm={() => onDelete(client)}
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
