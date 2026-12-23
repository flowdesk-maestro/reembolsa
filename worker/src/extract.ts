import { getBearerToken } from './auth'
import { errorResponse, jsonResponse } from './cors'
import type { Env } from './env'
import { ProviderNotConfiguredError } from './errors'
import { createAiProvider, createOcrProvider } from './extraction/factory'
import { ExpenseExtractionService } from './extraction/service'
import { NeonRequestError, fetchReceiptForUser } from './neon'

/**
 * Executa a extração OCR/IA de um comprovante já enviado. Nunca grava nem
 * confirma uma despesa: devolve apenas uma sugestão para o frontend
 * apresentar à revisão do usuário (docs/03-REGRAS-DE-NEGOCIO.md, seção
 * "Extração OCR/IA").
 */
export async function handleExtractReceipt(
  request: Request,
  env: Env,
  id: string,
): Promise<Response> {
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

  let ocrProvider
  let aiProvider
  try {
    ocrProvider = createOcrProvider(env)
    aiProvider = createAiProvider(env)
  } catch (error) {
    if (error instanceof ProviderNotConfiguredError) {
      return errorResponse(env, error.message, 501)
    }
    throw error
  }

  const service = new ExpenseExtractionService(ocrProvider, aiProvider)
  const bytes = await object.arrayBuffer()
  const result = await service.extract({
    bytes,
    contentType: object.httpMetadata?.contentType ?? 'application/octet-stream',
  })

  return jsonResponse(env, result)
}
