import type { Env } from '../env'
import { NeonRequestError, fetchExpensesForReport, fetchProfileFullName, fetchTripForReport } from '../neon'
import { AuthTokenError, verifyUser } from '../neonAuth'
import type { ReportData } from './types'

/**
 * Monta os dados do relatório sempre via as credenciais do próprio usuário
 * (JWT repassado), para que o RLS da Neon confirme a posse da viagem — nunca
 * via DATABASE_URL (que ignora RLS).
 */
export async function fetchReportData(
  env: Env,
  userToken: string,
  tripId: string,
): Promise<ReportData | null> {
  const trip = await fetchTripForReport(env, userToken, tripId)
  if (!trip || !trip.client) {
    return null
  }

  let user
  try {
    user = await verifyUser(env, userToken)
  } catch (error) {
    if (error instanceof AuthTokenError) {
      throw new NeonRequestError('Não foi possível identificar o usuário.', 401)
    }
    throw error
  }
  const expenses = await fetchExpensesForReport(env, userToken, tripId)

  if (!user.email) {
    return null
  }

  const fullName = await fetchProfileFullName(env, userToken, user.id)

  return {
    professional: { email: user.email, full_name: fullName },
    client: trip.client,
    trip: {
      purpose: trip.purpose,
      origin_city: trip.origin_city,
      origin_state: trip.origin_state,
      destination_city: trip.destination_city,
      destination_state: trip.destination_state,
      start_date: trip.start_date,
      end_date: trip.end_date,
      status: trip.status,
      km_inicial: trip.km_inicial,
      km_final: trip.km_final,
    },
    expenses,
  }
}
