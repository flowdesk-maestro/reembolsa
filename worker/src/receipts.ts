import { getBearerToken } from './auth'
import { corsHeaders, errorResponse, jsonResponse } from './cors'
import type { Env } from './env'
import {
  NeonRequestError,
  deleteReceiptRow,
  fetchReceiptForUser,
  insertReceipt,
} from './neon'
import { validateImageFile } from './validation'

const RETENTION_DAYS = 30

export async function handleUpload(request: Request, env: Env): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return errorResponse(env, 'Envio inválido: use multipart/form-data.', 400)
  }

  const expenseId = formData.get('expense_id')
  const file = formData.get('file')

  if (typeof expenseId !== 'string' || !expenseId) {
    return errorResponse(env, 'Campo expense_id é obrigatório.', 400)
  }
  if (!(file instanceof File)) {
    return errorResponse(env, 'Campo file é obrigatório.', 400)
  }

  const validation = await validateImageFile(file)
  if (!validation.ok) {
    return errorResponse(env, validation.error, 400)
  }

  const now = new Date()
  const expiresAt = new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000)
  const storagePath = `receipts/${expenseId}/${crypto.randomUUID()}.${validation.file.extension}`

  let receipt
  try {
    receipt = await insertReceipt(env, token, {
      expense_id: expenseId,
      storage_path: storagePath,
      uploaded_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  try {
    await env.RECEIPTS_BUCKET.put(storagePath, validation.file.bytes, {
      httpMetadata: { contentType: validation.file.contentType },
    })
  } catch (error) {
    console.error('Falha ao salvar o arquivo no R2:', error)
    await deleteReceiptRow(env, token, receipt.id)
    return errorResponse(env, 'Falha ao salvar o arquivo no armazenamento.', 500)
  }

  return jsonResponse(env, receipt, 201)
}

export async function handleGetReceipt(request: Request, env: Env, id: string): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let receipt
  try {
    receipt = await fetchReceiptForUser(env, token, id)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  if (!receipt) {
    return errorResponse(env, 'Comprovante não encontrado.', 404)
  }
  if (receipt.deleted_at) {
    return errorResponse(env, 'Comprovante expirado e removido.', 410)
  }

  const object = await env.RECEIPTS_BUCKET.get(receipt.storage_path)
  if (!object) {
    return errorResponse(env, 'Arquivo não encontrado no armazenamento.', 404)
  }

  return new Response(object.body, {
    status: 200,
    headers: {
      ...corsHeaders(env),
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': 'private, no-store',
    },
  })
}
