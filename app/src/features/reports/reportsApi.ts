import { getAccessToken, neon } from '../../lib/neonClient'
import type { ReportDelivery } from './types'

const WORKER_URL = import.meta.env.VITE_WORKER_URL

function requireWorkerUrl(): string {
  if (!WORKER_URL) {
    throw new Error(
      'Geração de relatório não está configurada (defina VITE_WORKER_URL em .env.local).',
    )
  }
  return WORKER_URL
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? fallback
  } catch {
    return fallback
  }
}

function isReportDelivery(value: unknown): value is ReportDelivery {
  return typeof value === 'object' && value !== null && 'status' in value && 'trip_id' in value
}

export async function listReportDeliveries(tripId: string): Promise<ReportDelivery[]> {
  const { data, error } = await neon
    .from('report_deliveries')
    .select('id, trip_id, generated_at, sent_at, status, error_message')
    .eq('trip_id', tripId)
    .order('generated_at', { ascending: false })
    .returns<ReportDelivery[]>()

  if (error) throw error
  return data
}

export async function downloadReportPdf(tripId: string, tripPurpose: string): Promise<void> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/trips/${tripId}/report`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao gerar o PDF (${response.status}).`))
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `relatorio-${slugify(tripPurpose) || 'viagem'}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export async function sendReportEmail(tripId: string): Promise<ReportDelivery> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/trips/${tripId}/send-report`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (isReportDelivery(body)) {
    return body
  }

  const message =
    body && typeof body === 'object' && 'error' in body && typeof (body as { error: unknown }).error === 'string'
      ? (body as { error: string }).error
      : `Erro ao enviar o relatório (${response.status}).`
  throw new Error(message)
}
