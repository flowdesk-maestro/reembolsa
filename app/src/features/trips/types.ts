export type TripStatus = 'open' | 'closed'

export type Trip = {
  id: string
  client_id: string
  client: { id: string; name: string } | null
  purpose: string
  origin_city: string | null
  origin_state: string | null
  destination_city: string
  destination_state: string
  start_date: string
  end_date: string | null
  status: TripStatus
  km_inicial: number | null
  km_final: number | null
  created_at: string
  updated_at: string
}

export type TripInput = {
  client_id: string
  purpose: string
  origin_city: string | null
  origin_state: string | null
  destination_city: string
  destination_state: string
  start_date: string
  km_inicial: number | null
  km_final: number | null
}
