import type { AiProviderId } from '../extraction/factory'

export type AiModelOption = { id: string; label: string; free?: boolean }

const ANTHROPIC_VERSION = '2026-10-21'

const NON_CHAT_ID_PATTERN = /whisper|tts|dall-e|embedding|moderation|davinci|babbage|curie|ada/i

async function listAnthropicModels(apiKey: string): Promise<AiModelOption[]> {
  const response = await fetch('https://api.anthropic.com/v1/models?limit=1000', {
    headers: { 'x-api-key': apiKey, 'anthropic-version': ANTHROPIC_VERSION },
  })
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Anthropic API respondeu ${response.status}: ${body.slice(0, 300)}`)
  }
  const data = (await response.json()) as { data?: { id: string; display_name?: string }[] }
  return (data.data ?? []).map((model) => ({ id: model.id, label: model.display_name ?? model.id }))
}

async function listOpenAiModels(apiKey: string): Promise<AiModelOption[]> {
  const response = await fetch('https://api.openai.com/v1/models', {
    headers: { Authorization: `Bearer ${apiKey}` },
  })
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`OpenAI API respondeu ${response.status}: ${body.slice(0, 300)}`)
  }
  const data = (await response.json()) as { data?: { id: string; created?: number }[] }
  return (data.data ?? [])
    .filter((model) => !NON_CHAT_ID_PATTERN.test(model.id))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .map((model) => ({ id: model.id, label: model.id }))
}

async function listOpenRouterModels(apiKey: string): Promise<AiModelOption[]> {
  const response = await fetch('https://openrouter.ai/api/v1/models', {
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : undefined,
  })
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`OpenRouter API respondeu ${response.status}: ${body.slice(0, 300)}`)
  }
  const data = (await response.json()) as {
    data?: {
      id: string
      name?: string
      pricing?: { prompt?: string }
      architecture?: { input_modalities?: string[]; tokenizer?: string }
    }[]
  }
  return (data.data ?? [])
    .filter((model) => model.architecture?.input_modalities?.includes('image'))
    .filter((model) => isStableSingleModel(model.id, model.architecture?.tokenizer))
    .map((model) => ({
      id: model.id,
      label: model.name ?? model.id,
      free: model.pricing?.prompt === '0',
    }))
    .sort((a, b) => Number(b.free) - Number(a.free) || a.label.localeCompare(b.label))
}

/**
 * A OpenRouter marca com `tokenizer: "Router"` tanto apelidos de "modelo mais
 * recente" de um único fornecedor (id começando com "~", ex.:
 * "~anthropic/claude-sonnet-latest" — estável, sempre o mesmo fornecedor)
 * quanto roteadores de fato (ex.: "openrouter/free", que sorteia entre
 * vários modelos gratuitos de fornecedores distintos a cada chamada,
 * incluindo provedores instáveis). Só os segundos são excluídos aqui: eles
 * dão erros intermitentes e imprevisíveis (429/503 trocando de fornecedor a
 * cada tentativa) que não fazem sentido para uma leitura automática
 * confiável de comprovantes.
 */
function isStableSingleModel(id: string, tokenizer: string | undefined): boolean {
  return tokenizer !== 'Router' || id.startsWith('~')
}

async function listGeminiModels(apiKey: string): Promise<AiModelOption[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(apiKey)}`,
  )
  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Gemini API respondeu ${response.status}: ${body.slice(0, 300)}`)
  }
  const data = (await response.json()) as {
    models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[]
  }
  return (data.models ?? [])
    .filter((model) => model.supportedGenerationMethods?.includes('generateContent'))
    .map((model) => {
      const id = model.name.replace(/^models\//, '')
      return { id, label: model.displayName ?? id }
    })
}

/**
 * Busca a lista de modelos disponíveis direto no provedor, usando a chave
 * que o usuário acabou de digitar (ainda não precisa estar salva). Evita que
 * o usuário tenha que adivinhar um ID de modelo válido.
 */
export async function listModelsFor(provider: AiProviderId, apiKey: string): Promise<AiModelOption[]> {
  switch (provider) {
    case 'anthropic':
      return listAnthropicModels(apiKey)
    case 'openai':
      return listOpenAiModels(apiKey)
    case 'openrouter':
      return listOpenRouterModels(apiKey)
    case 'gemini':
      return listGeminiModels(apiKey)
  }
}
