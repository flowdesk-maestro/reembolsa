import { neon } from '../../lib/neonClient'
import type { Trip, TripInput } from './types'

const TRIP_COLUMNS =
  'id, client_id, purpose, origin_city, origin_state, destination_city, destination_state, start_date, end_date, status, km_inicial, km_final, created_at, updated_at, client:clients(id, name)'

export async function listTrips(): Promise<Trip[]> {
  const { data, error } = await neon
    .from('trips')
    .select(TRIP_COLUMNS)
    .order('start_date', { ascending: false })
    .returns<Trip[]>()

  if (error) throw error
  return data
}

export async function createTrip(input: TripInput): Promise<Trip> {
  const { data: sessionData, error: sessionError } = await neon.auth.getSession()
  if (sessionError) throw sessionError
  if (!sessionData?.user) throw new Error('Usuário não autenticado.')

  const { data, error } = await neon
    .from('trips')
    .insert({ ...input, user_id: sessionData.user.id })
    .select(TRIP_COLUMNS)
    .single()
    .returns<Trip>()

  if (error) throw error
  return data
}

export async function updateTrip(id: string, input: TripInput): Promise<Trip> {
  const { data, error } = await neon
    .from('trips')
    .update(input)
    .eq('id', id)
    .select(TRIP_COLUMNS)
    .single()
    .returns<Trip>()

  if (error) throw error
  return data
}

export async function closeTrip(id: string, endDate: string): Promise<Trip> {
  const { data, error } = await neon
    .from('trips')
    .update({ status: 'closed', end_date: endDate })
    .eq('id', id)
    .select(TRIP_COLUMNS)
    .single()
    .returns<Trip>()

  if (error) throw error
  return data
}

export async function deleteTrip(id: string): Promise<void> {
  const { error } = await neon.from('trips').delete().eq('id', id)
  if (error) throw error
}

export async function reopenTrip(id: string): Promise<Trip> {
  const { data, error } = await neon
    .from('trips')
    .update({ status: 'open', end_date: null })
    .eq('id', id)
    .select(TRIP_COLUMNS)
    .single()
    .returns<Trip>()

  if (error) throw error
  return data
}
