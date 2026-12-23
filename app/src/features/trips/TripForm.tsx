import { useState, type FormEvent } from 'react'
import type { Client } from '../clients/types'
import type { Trip, TripInput } from './types'

type TripFormProps = {
  clients: Client[]
  initialTrip?: Trip | null
  onSubmit: (input: TripInput) => Promise<void>
  onCancel: () => void
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function TripForm({ clients, initialTrip, onSubmit, onCancel }: TripFormProps) {
  const [clientId, setClientId] = useState(initialTrip?.client_id ?? clients[0]?.id ?? '')
  const [purpose, setPurpose] = useState(initialTrip?.purpose ?? '')
  const [originCity, setOriginCity] = useState(initialTrip?.origin_city ?? '')
  const [originState, setOriginState] = useState(initialTrip?.origin_state ?? '')
  const [destinationCity, setDestinationCity] = useState(initialTrip?.destination_city ?? '')
  const [destinationState, setDestinationState] = useState(initialTrip?.destination_state ?? '')
  const [startDate, setStartDate] = useState(initialTrip?.start_date ?? today())
  const [kmInicial, setKmInicial] = useState(
    initialTrip?.km_inicial != null ? String(initialTrip.km_inicial) : '',
  )
  const [kmFinal, setKmFinal] = useState(
    initialTrip?.km_final != null ? String(initialTrip.km_final) : '',
  )
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isEditing = Boolean(initialTrip)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setErrorMessage(null)

    try {
      await onSubmit({
        client_id: clientId,
        purpose: purpose.trim(),
        origin_city: originCity.trim() || null,
        origin_state: originState.trim() || null,
        destination_city: destinationCity.trim(),
        destination_state: destinationState.trim(),
        start_date: startDate,
        km_inicial: kmInicial.trim() ? Number(kmInicial) : null,
        km_final: kmFinal.trim() ? Number(kmFinal) : null,
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Erro ao salvar a viagem.')
    } finally {
      setSaving(false)
    }
  }

  if (clients.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-ink-300 bg-paper/60 p-5 text-sm text-ink-500">
        Cadastre um cliente antes de abrir uma viagem.
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 ticket p-4">
      <h2 className="text-base font-bold text-ink-900">
        {isEditing ? 'Editar viagem' : 'Nova viagem'}
      </h2>

      <div>
        <label htmlFor="trip-client" className="field-label">
          Cliente
        </label>
        <select
          id="trip-client"
          required
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          className="field-input"
        >
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="trip-purpose" className="field-label">
          Finalidade
        </label>
        <input
          id="trip-purpose"
          type="text"
          required
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          className="field-input"
        />
      </div>

      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <div>
          <label htmlFor="trip-origin-city" className="field-label">
            Origem
          </label>
          <input
            id="trip-origin-city"
            type="text"
            placeholder="Cidade (opcional)"
            value={originCity}
            onChange={(event) => setOriginCity(event.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="trip-origin-state" className="field-label">
            UF
          </label>
          <input
            id="trip-origin-state"
            type="text"
            maxLength={2}
            placeholder="UF"
            value={originState}
            onChange={(event) => setOriginState(event.target.value.toUpperCase())}
            className="field-input uppercase"
          />
        </div>
      </div>

      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <div>
          <label htmlFor="trip-destination-city" className="field-label">
            Destino
          </label>
          <input
            id="trip-destination-city"
            type="text"
            required
            placeholder="Cidade"
            value={destinationCity}
            onChange={(event) => setDestinationCity(event.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="trip-destination-state" className="field-label">
            UF
          </label>
          <input
            id="trip-destination-state"
            type="text"
            required
            maxLength={2}
            placeholder="UF"
            value={destinationState}
            onChange={(event) => setDestinationState(event.target.value.toUpperCase())}
            className="field-input uppercase"
          />
        </div>
      </div>

      <div>
        <label htmlFor="trip-start-date" className="field-label">
          Data de início
        </label>
        <input
          id="trip-start-date"
          type="date"
          required
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          className="field-input"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="trip-km-inicial" className="field-label">
            KM inicial
          </label>
          <input
            id="trip-km-inicial"
            type="number"
            min="0"
            inputMode="numeric"
            value={kmInicial}
            onChange={(event) => setKmInicial(event.target.value)}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor="trip-km-final" className="field-label">
            KM final
          </label>
          <input
            id="trip-km-final"
            type="number"
            min="0"
            inputMode="numeric"
            value={kmFinal}
            onChange={(event) => setKmFinal(event.target.value)}
            className="field-input"
          />
        </div>
      </div>
      <p className="text-xs text-ink-400">
        KM inicial e final são opcionais — preencha para incluir o reembolso de quilometragem no
        relatório. O custo por km é calculado automaticamente (despesas da viagem ÷ km rodado).
      </p>

      {errorMessage && (
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary flex-1">
          {saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Abrir viagem'}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  )
}
