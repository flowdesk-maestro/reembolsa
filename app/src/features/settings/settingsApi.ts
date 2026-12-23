import { getAccessToken } from '../../lib/neonClient'
import type { AiCredentialsStatus, AiModelOption, AiProviderId } from './types'

const WORKER_URL = import.meta.env.VITE_WORKER_URL

function requireWorkerUrl(): string {
  if (!WORKER_URL) {
    throw new Error('Configurações não disponíveis (defina VITE_WORKER_URL em .env.local).')
  }
  return WORKER_URL
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? fallback
  } catch {
    return fallback
  }
}

export async function getAiCredentials(): Promise<AiCredentialsStatus | null> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/settings/ai-credentials`, {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao carregar as configurações (${response.status}).`))
  }

  return (await response.json()) as AiCredentialsStatus | null
}

export async function saveAiCredentials(input: {
  provider: AiProviderId
  api_key: string
  model: string
}): Promise<AiCredentialsStatus> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/settings/ai-credentials`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao salvar a chave de IA (${response.status}).`))
  }

  return (await response.json()) as AiCredentialsStatus
}

export async function listAiModels(provider: AiProviderId, apiKey: string): Promise<AiModelOption[]> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/settings/ai-models`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, api_key: apiKey }),
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao consultar os modelos (${response.status}).`))
  }

  const body = (await response.json()) as { models: AiModelOption[] }
  return body.models
}

export async function deleteAiCredentials(): Promise<void> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()

  const response = await fetch(`${workerUrl}/settings/ai-credentials`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao remover a chave de IA (${response.status}).`))
  }
}
