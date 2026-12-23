import { useEffect, useState } from 'react'
import { listClients } from '../clients/clientsApi'
import type { Client } from '../clients/types'
import { TripDetail } from './TripDetail'
import { TripForm } from './TripForm'
import { TripList } from './TripList'
import { closeTrip, createTrip, deleteTrip, listTrips, reopenTrip, updateTrip } from './tripsApi'
import type { Trip, TripInput } from './types'

type FormState = { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; trip: Trip }

export function TripsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formState, setFormState] = useState<FormState>({ mode: 'closed' })
  const [closingTripId, setClosingTripId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [viewingTripId, setViewingTripId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([listClients(), listTrips()])
      .then(([clientsData, tripsData]) => {
        if (!cancelled) {
          setClients(clientsData)
          setTrips(tripsData)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Erro ao carregar as viagens.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const upsertTrip = (trip: Trip) => {
    setTrips((current) => {
      const exists = current.some((existing) => existing.id === trip.id)
      const next = exists
        ? current.map((existing) => (existing.id === trip.id ? trip : existing))
        : [...current, trip]
      return next.sort((a, b) => b.start_date.localeCompare(a.start_date))
    })
  }

  const handleCreate = async (input: TripInput) => {
    const trip = await createTrip(input)
    upsertTrip(trip)
    setFormState({ mode: 'closed' })
  }

  const handleUpdate = async (id: string, input: TripInput) => {
    const trip = await updateTrip(id, input)
    upsertTrip(trip)
    setFormState({ mode: 'closed' })
  }

  const handleConfirmClose = async (id: string, endDate: string) => {
    const trip = await closeTrip(id, endDate)
    upsertTrip(trip)
    setClosingTripId(null)
  }

  const handleReopen = async (trip: Trip) => {
    setActionError(null)
    try {
      const updated = await reopenTrip(trip.id)
      upsertTrip(updated)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Erro ao reabrir a viagem.')
    }
  }

  const handleDelete = async (trip: Trip) => {
    setActionError(null)
    try {
      await deleteTrip(trip.id)
      setTrips((current) => current.filter((existing) => existing.id !== trip.id))
      if (viewingTripId === trip.id) setViewingTripId(null)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Erro ao excluir a viagem.')
    }
  }

  const viewingTrip = trips.find((trip) => trip.id === viewingTripId) ?? null

  if (viewingTrip) {
    return <TripDetail trip={viewingTrip} onBack={() => setViewingTripId(null)} />
  }

  return (
    <section aria-labelledby="viagens-titulo" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="viagens-titulo" className="text-lg font-bold text-ink-900">
          Viagens
        </h2>
        {formState.mode === 'closed' && (
          <button
            type="button"
            onClick={() => setFormState({ mode: 'create' })}
            className="btn-primary btn-sm"
          >
            Nova viagem
          </button>
        )}
      </div>

      {formState.mode === 'create' && (
        <TripForm
          clients={clients}
          onSubmit={handleCreate}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      )}
      {formState.mode === 'edit' && (
        <TripForm
          clients={clients}
          initialTrip={formState.trip}
          onSubmit={(input) => handleUpdate(formState.trip.id, input)}
          onCancel={() => setFormState({ mode: 'closed' })}
        />
      )}

      {loading && <p className="text-sm text-ink-500">Carregando viagens...</p>}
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
        <TripList
          trips={trips}
          closingTripId={closingTripId}
          onOpen={(trip) => setViewingTripId(trip.id)}
          onEdit={(trip) => setFormState({ mode: 'edit', trip })}
          onStartClose={(trip) => {
            setActionError(null)
            setClosingTripId(trip.id)
          }}
          onCancelClose={() => setClosingTripId(null)}
          onConfirmClose={handleConfirmClose}
          onReopen={handleReopen}
          onDelete={handleDelete}
        />
      )}
    </section>
  )
}
