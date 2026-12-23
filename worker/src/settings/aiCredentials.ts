import { getBearerToken } from '../auth'
import { corsHeaders, errorResponse, jsonResponse } from '../cors'
import type { Env } from '../env'
import { AI_PROVIDER_IDS, isAiProviderId } from '../extraction/factory'
import { NeonRequestError, deleteAiCredentials, fetchAiCredentials, upsertAiCredentials } from '../neon'
import type { AiCredentialsRow } from '../neon'
import { AuthTokenError, verifyUser } from '../neonAuth'
import { encryptSecret, previewOf } from './crypto'
import { listModelsFor } from './listModels'

type AiCredentialsView = { provider: string; model: string | null; key_preview: string }

function toView(row: AiCredentialsRow): AiCredentialsView {
  return { provider: row.provider, model: row.model, key_preview: row.key_preview }
}

/**
 * Cada usuário traz sua própria chave de IA (BYOK): este handler só lê/grava
 * a credencial do próprio usuário autenticado (RLS via JWT repassado à Data
 * API — nunca DATABASE_URL). A chave em si nunca é devolvida ao frontend,
 * só os 4 últimos caracteres (key_preview).
 */
export async function handleGetAiCredentials(request: Request, env: Env): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  try {
    const row = await fetchAiCredentials(env, token)
    return jsonResponse(env, row ? toView(row) : null)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }
}

export async function handlePutAiCredentials(request: Request, env: Env): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return errorResponse(env, 'Corpo inválido: envie JSON.', 400)
  }

  if (typeof body !== 'object' || body === null) {
    return errorResponse(env, 'Corpo inválido: envie JSON.', 400)
  }
  const { provider, api_key: apiKey, model } = body as Record<string, unknown>

  if (typeof provider !== 'string' || !isAiProviderId(provider)) {
    return errorResponse(
      env,
      `Provedor inválido. Use um destes: ${AI_PROVIDER_IDS.join(', ')}.`,
      400,
    )
  }
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return errorResponse(env, 'Campo api_key é obrigatório.', 400)
  }
  const trimmedModel = typeof model === 'string' ? model.trim() : ''
  if (provider !== 'anthropic' && !trimmedModel) {
    return errorResponse(env, `Informe o modelo a usar com o provedor "${provider}".`, 400)
  }

  if (!env.SETTINGS_ENCRYPTION_KEY) {
    return errorResponse(env, 'Configuração do servidor incompleta (SETTINGS_ENCRYPTION_KEY).', 500)
  }

  let userId: string
  try {
    userId = (await verifyUser(env, token)).id
  } catch (error) {
    if (error instanceof AuthTokenError) {
      return errorResponse(env, 'Não foi possível identificar o usuário.', 401)
    }
    throw error
  }

  const encryptedKey = await encryptSecret(env.SETTINGS_ENCRYPTION_KEY, apiKey.trim())
  const keyPreview = previewOf(apiKey)
  const resolvedModel = trimmedModel || null

  try {
    await upsertAiCredentials(env, token, userId, {
      provider,
      model: resolvedModel,
      encrypted_key: encryptedKey,
      key_preview: keyPreview,
    })
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  return jsonResponse(env, { provider, model: resolvedModel, key_preview: keyPreview })
}

/**
 * Lista os modelos disponíveis direto no provedor, usando a chave que o
 * usuário acabou de digitar (ainda não precisa estar salva) — evita que ele
 * tenha que adivinhar um ID de modelo válido na mão.
 */
export async function handleListAiModels(request: Request, env: Env): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return errorResponse(env, 'Corpo inválido: envie JSON.', 400)
  }

  if (typeof body !== 'object' || body === null) {
    return errorResponse(env, 'Corpo inválido: envie JSON.', 400)
  }
  const { provider, api_key: apiKey } = body as Record<string, unknown>

  if (typeof provider !== 'string' || !isAiProviderId(provider)) {
    return errorResponse(
      env,
      `Provedor inválido. Use um destes: ${AI_PROVIDER_IDS.join(', ')}.`,
      400,
    )
  }
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return errorResponse(env, 'Campo api_key é obrigatório.', 400)
  }

  try {
    const models = await listModelsFor(provider, apiKey.trim())
    return jsonResponse(env, { models })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Falha ao consultar modelos.'
    return errorResponse(env, message, 502)
  }
}

export async function handleDeleteAiCredentials(request: Request, env: Env): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  try {
    await deleteAiCredentials(env, token)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  return new Response(null, { status: 204, headers: corsHeaders(env) })
}
