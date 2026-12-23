import { getAccessToken, neon } from '../../lib/neonClient'
import type { ExpenseExtractionResult, Receipt } from './types'

const WORKER_URL = import.meta.env.VITE_WORKER_URL

function requireWorkerUrl(): string {
  if (!WORKER_URL) {
    throw new Error(
      'Upload de comprovantes não está configurado (defina VITE_WORKER_URL em .env.local).',
    )
  }
  return WORKER_URL
}

export async function listReceipts(expenseId: string): Promise<Receipt[]> {
  const { data, error } = await neon
    .from('receipts')
    .select('id, expense_id, storage_path, uploaded_at, expires_at, deleted_at')
    .eq('expense_id', expenseId)
    .is('deleted_at', null)
    .order('uploaded_at', { ascending: false })
    .returns<Receipt[]>()

  if (error) throw error
  return data
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? fallback
  } catch {
    return fallback
  }
}

export async function uploadReceipt(expenseId: string, file: File): Promise<Receipt> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const formData = new FormData()
  formData.append('expense_id', expenseId)
  formData.append('file', file)

  const response = await fetch(`${workerUrl}/receipts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, `Erro ao enviar o comprovante (${response.status}).`),
    )
  }

  return (await response.json()) as Receipt
}

export async function fetchReceiptObjectUrl(receiptId: string): Promise<string> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/receipts/${receiptId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, `Erro ao abrir o comprovante (${response.status}).`),
    )
  }

  const blob = await response.blob()
  return URL.createObjectURL(blob)
}

export async function extractReceiptData(receiptId: string): Promise<ExpenseExtractionResult> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/receipts/${receiptId}/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, `Erro ao sugerir dados do comprovante (${response.status}).`),
    )
  }

  return (await response.json()) as ExpenseExtractionResult
}
