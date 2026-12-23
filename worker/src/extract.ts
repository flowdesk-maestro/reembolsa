import { getBearerToken } from './auth'
import { errorResponse, jsonResponse } from './cors'
import type { Env } from './env'
import { createAiProviderFor, createOcrProvider, isAiProviderId } from './extraction/factory'
import { MockAiProvider } from './extraction/mockProviders'
import { ExpenseExtractionService } from './extraction/service'
import { NeonRequestError, fetchAiCredentials, fetchReceiptForUser } from './neon'
import { decryptSecret } from './settings/crypto'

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

  let credentials
  try {
    credentials = await fetchAiCredentials(env, token)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  const ocrProvider = createOcrProvider(env)
  let aiProvider
  if (!credentials || !isAiProviderId(credentials.provider)) {
    aiProvider = new MockAiProvider()
  } else {
    const apiKey = await decryptSecret(env.SETTINGS_ENCRYPTION_KEY, credentials.encrypted_key)
    aiProvider = createAiProviderFor(credentials.provider, apiKey, credentials.model)
  }

  const service = new ExpenseExtractionService(ocrProvider, aiProvider)
  const bytes = await object.arrayBuffer()
  const result = await service.extract({
    bytes,
    contentType: object.httpMetadata?.contentType ?? 'application/octet-stream',
  })

  return jsonResponse(env, result)
}
