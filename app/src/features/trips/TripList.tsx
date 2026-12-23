import { ConfirmButton } from '../../components/ConfirmButton'
import { CloseTripForm } from './CloseTripForm'
import type { Trip } from './types'

type TripListProps = {
  trips: Trip[]
  closingTripId: string | null
  onOpen: (trip: Trip) => void
  onEdit: (trip: Trip) => void
  onStartClose: (trip: Trip) => void
  onCancelClose: () => void
  onConfirmClose: (id: string, endDate: string) => Promise<void>
  onReopen: (trip: Trip) => void
  onDelete: (trip: Trip) => void
}

function formatDate(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function TripList({
  trips,
  closingTripId,
  onOpen,
  onEdit,
  onStartClose,
  onCancelClose,
  onConfirmClose,
  onReopen,
  onDelete,
}: TripListProps) {
  if (trips.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-300 bg-paper/60 p-5 text-sm text-ink-500">
        Nenhuma viagem cadastrada ainda.
      </p>
    )
  }

  return (
    <ul className="space-y-5">
      {trips.map((trip) => (
        <li key={trip.id} className="space-y-2">
          <div className="ticket overflow-visible">
            <div className="flex items-start justify-between gap-3 px-4 pb-4 pt-4">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-ink-900">{trip.purpose}</p>
                <p className="truncate text-sm text-ink-500">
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
              </div>
              <span className={trip.status === 'open' ? 'stamp-open' : 'stamp-closed'}>
                {trip.status === 'open' ? 'Aberta' : 'Encerrada'}
              </span>
            </div>

            <div className="ticket-seam mx-4" />

            <div className="flex flex-wrap gap-2 px-4 pb-4 pt-4">
              <button type="button" onClick={() => onOpen(trip)} className="btn-primary btn-sm">
                Abrir despesas
              </button>
              <button type="button" onClick={() => onEdit(trip)} className="btn-secondary btn-sm">
                Editar
              </button>
              {trip.status === 'open' ? (
                <button
                  type="button"
                  onClick={() => onStartClose(trip)}
                  className="btn-sm inline-flex items-center justify-center rounded-xl border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                >
                  Encerrar
                </button>
              ) : (
                <button type="button" onClick={() => onReopen(trip)} className="btn-secondary btn-sm">
                  Reabrir
                </button>
              )}
              <ConfirmButton
                label="Excluir"
                confirmLabel="Confirmar exclusão"
                onConfirm={() => onDelete(trip)}
              />
            </div>
          </div>

          {closingTripId === trip.id && (
            <CloseTripForm
              onConfirm={(endDate) => onConfirmClose(trip.id, endDate)}
              onCancel={onCancelClose}
            />
          )}
        </li>
      ))}
    </ul>
  )
}
