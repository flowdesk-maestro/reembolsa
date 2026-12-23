import type { Env } from './env'

export class NeonRequestError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

type ReceiptRow = {
  id: string
  expense_id: string
  storage_path: string
  uploaded_at: string
  expires_at: string
  deleted_at: string | null
}

async function request(
  env: Env,
  path: string,
  init: RequestInit & { userToken: string },
): Promise<Response> {
  return fetch(`${env.NEON_DATA_API_URL}/${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${init.userToken}`,
      'Content-Type': 'application/json',
    },
  })
}

export async function insertReceipt(
  env: Env,
  userToken: string,
  input: { expense_id: string; storage_path: string; uploaded_at: string; expires_at: string },
): Promise<ReceiptRow> {
  const response = await request(env, 'receipts', {
    method: 'POST',
    userToken,
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    const text = await response.text()
    console.error('Erro ao registrar comprovante na Neon:', response.status, text)
    throw new NeonRequestError(
      'Não foi possível registrar o comprovante.',
      response.status === 401 || response.status === 403 ? response.status : 502,
    )
  }

  const rows = (await response.json()) as ReceiptRow[]
  const row = rows[0]
  if (!row) {
    throw new NeonRequestError('Registro do comprovante não retornou dados.', 502)
  }
  return row
}

export async function deleteReceiptRow(env: Env, userToken: string, id: string): Promise<void> {
  await request(env, `receipts?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', userToken })
}

export async function fetchReceiptForUser(
  env: Env,
  userToken: string,
  id: string,
): Promise<ReceiptRow | null> {
  const response = await request(
    env,
    `receipts?id=eq.${encodeURIComponent(id)}&select=id,expense_id,storage_path,uploaded_at,expires_at,deleted_at`,
    { method: 'GET', userToken },
  )

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao consultar o comprovante (${response.status}).`, 502)
  }

  const rows = (await response.json()) as ReceiptRow[]
  return rows[0] ?? null
}

export type TripReportRow = {
  purpose: string
  origin_city: string | null
  origin_state: string | null
  destination_city: string
  destination_state: string
  start_date: string
  end_date: string | null
  status: 'open' | 'closed'
  km_inicial: number | null
  km_final: number | null
  client: { name: string; email: string } | null
}

export type ExpenseReportRow = {
  expense_date: string
  category: string
  establishment: string
  description: string | null
  amount: number
  receipts: { storage_path: string; deleted_at: string | null }[]
}

export type ReportDeliveryRow = {
  id: string
  trip_id: string
  generated_at: string
  sent_at: string | null
  status: 'pending' | 'sent' | 'failed'
  error_message: string | null
}

export type AiCredentialsRow = {
  provider: string
  model: string | null
  encrypted_key: string
  key_preview: string
}

export async function fetchAiCredentials(
  env: Env,
  userToken: string,
): Promise<AiCredentialsRow | null> {
  const response = await request(env, 'ai_credentials?select=provider,model,encrypted_key,key_preview', {
    method: 'GET',
    userToken,
  })

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao consultar a credencial de IA (${response.status}).`, 502)
  }

  const rows = (await response.json()) as AiCredentialsRow[]
  return rows[0] ?? null
}

export async function upsertAiCredentials(
  env: Env,
  userToken: string,
  userId: string,
  input: { provider: string; model: string | null; encrypted_key: string; key_preview: string },
): Promise<void> {
  const response = await request(env, 'ai_credentials', {
    method: 'POST',
    userToken,
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ user_id: userId, ...input }),
  })

  if (!response.ok) {
    const text = await response.text()
    console.error('Erro ao gravar a credencial de IA na Neon:', response.status, text)
    throw new NeonRequestError('Não foi possível salvar a credencial de IA.', 502)
  }
}

export async function deleteAiCredentials(env: Env, userToken: string): Promise<void> {
  const response = await request(env, 'ai_credentials', { method: 'DELETE', userToken })
  if (!response.ok) {
    throw new NeonRequestError(`Erro ao remover a credencial de IA (${response.status}).`, 502)
  }
}

export async function fetchProfileFullName(
  env: Env,
  userToken: string,
  userId: string,
): Promise<string | null> {
  const response = await request(env, `profiles?id=eq.${encodeURIComponent(userId)}&select=full_name`, {
    method: 'GET',
    userToken,
  })

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao consultar o perfil (${response.status}).`, 502)
  }

  const rows = (await response.json()) as { full_name: string | null }[]
  return rows[0]?.full_name ?? null
}

export async function fetchTripForReport(
  env: Env,
  userToken: string,
  tripId: string,
): Promise<TripReportRow | null> {
  const response = await request(
    env,
    `trips?id=eq.${encodeURIComponent(tripId)}&select=purpose,origin_city,origin_state,destination_city,destination_state,start_date,end_date,status,km_inicial,km_final,client:clients(name,email)`,
    { method: 'GET', userToken },
  )

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao consultar a viagem (${response.status}).`, 502)
  }

  const rows = (await response.json()) as TripReportRow[]
  return rows[0] ?? null
}

export async function fetchExpensesForReport(
  env: Env,
  userToken: string,
  tripId: string,
): Promise<ExpenseReportRow[]> {
  const response = await request(
    env,
    `expenses?trip_id=eq.${encodeURIComponent(tripId)}&select=expense_date,category,establishment,description,amount,receipts(storage_path,deleted_at)&order=expense_date.asc`,
    { method: 'GET', userToken },
  )

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao consultar as despesas (${response.status}).`, 502)
  }

  return (await response.json()) as ExpenseReportRow[]
}

export async function insertReportDelivery(
  env: Env,
  userToken: string,
  tripId: string,
): Promise<ReportDeliveryRow> {
  const response = await request(env, 'report_deliveries', {
    method: 'POST',
    userToken,
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ trip_id: tripId }),
  })

  if (!response.ok) {
    const text = await response.text()
    console.error('Erro ao registrar envio de relatório na Neon:', response.status, text)
    throw new NeonRequestError('Não foi possível registrar o envio.', 502)
  }

  const rows = (await response.json()) as ReportDeliveryRow[]
  const row = rows[0]
  if (!row) {
    throw new NeonRequestError('Registro de envio não retornou dados.', 502)
  }
  return row
}

async function patchReportDelivery(
  env: Env,
  userToken: string,
  id: string,
  body: Record<string, unknown>,
): Promise<ReportDeliveryRow> {
  const response = await request(env, `report_deliveries?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    userToken,
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new NeonRequestError(`Erro ao atualizar o envio (${response.status}).`, 502)
  }

  const rows = (await response.json()) as ReportDeliveryRow[]
  const row = rows[0]
  if (!row) {
    throw new NeonRequestError('Atualização do envio não retornou dados.', 502)
  }
  return row
}

export async function markReportDeliverySent(
  env: Env,
  userToken: string,
  id: string,
): Promise<ReportDeliveryRow> {
  return patchReportDelivery(env, userToken, id, {
    status: 'sent',
    sent_at: new Date().toISOString(),
  })
}

export async function markReportDeliveryFailed(
  env: Env,
  userToken: string,
  id: string,
  errorMessage: string,
): Promise<ReportDeliveryRow> {
  return patchReportDelivery(env, userToken, id, {
    status: 'failed',
    error_message: errorMessage,
  })
}
