import type { Env } from '../env'
import { ProviderNotConfiguredError } from '../errors'
import { AnthropicAiProvider } from './anthropicProvider'
import { GeminiAiProvider } from './geminiProvider'
import { MockOcrProvider } from './mockProviders'
import { OpenAiAiProvider } from './openAiProvider'
import { OpenRouterAiProvider } from './openRouterProvider'
import type { AiProvider, OcrProvider } from './types'

/**
 * Seleciona o adaptador de OCR por configuração (OCR_PROVIDER), nunca por um
 * nome de fornecedor hardcoded na lógica de negócio (docs/02-ARQUITETURA.md
 * §3). Hoje só existe o adaptador "mock" de OCR: todos os adaptadores reais
 * de IA leem a imagem diretamente (visão multimodal), sem precisar de um
 * passo de OCR separado.
 */
export function createOcrProvider(env: Env): OcrProvider {
  const provider = (env.OCR_PROVIDER ?? '').trim().toLowerCase()

  if (!provider || provider === 'mock') {
    return new MockOcrProvider()
  }

  throw new ProviderNotConfiguredError(
    `Provedor de OCR "${env.OCR_PROVIDER}" ainda não possui adaptador implementado.`,
  )
}

export const AI_PROVIDER_IDS = ['anthropic', 'openai', 'openrouter', 'gemini'] as const
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number]

export function isAiProviderId(value: string): value is AiProviderId {
  return (AI_PROVIDER_IDS as readonly string[]).includes(value)
}

/**
 * Constrói o adaptador de IA a partir da credencial do próprio usuário
 * (nunca uma chave global do Worker — ver src/settings/). `model` vazio usa
 * o padrão do adaptador, quando houver um razoável; para os demais, o
 * usuário precisa informar o modelo nas Configurações.
 */
export function createAiProviderFor(provider: AiProviderId, apiKey: string, model: string | null): AiProvider {
  switch (provider) {
    case 'anthropic':
      return new AnthropicAiProvider(apiKey, model ?? '')
    case 'openai':
      return new OpenAiAiProvider(apiKey, model ?? '')
    case 'openrouter':
      return new OpenRouterAiProvider(apiKey, model ?? '')
    case 'gemini':
      return new GeminiAiProvider(apiKey, model ?? '')
  }
}
