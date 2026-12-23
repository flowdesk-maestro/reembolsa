import type { Env } from '../env'
import { ProviderNotConfiguredError } from '../errors'
import { MockAiProvider, MockOcrProvider } from './mockProviders'
import type { AiProvider, OcrProvider } from './types'

/**
 * Seleciona o adaptador por configuração (OCR_PROVIDER/AI_PROVIDER), nunca
 * por um nome de fornecedor hardcoded na lógica de negócio (conforme
 * docs/02-ARQUITETURA.md §3). Hoje só existe o adaptador "mock": novos
 * fornecedores devem ser adicionados aqui como um `case` a mais, sem mudar
 * quem chama createOcrProvider/createAiProvider.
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

export function createAiProvider(env: Env): AiProvider {
  const provider = (env.AI_PROVIDER ?? '').trim().toLowerCase()

  if (!provider || provider === 'mock') {
    return new MockAiProvider()
  }

  throw new ProviderNotConfiguredError(
    `Provedor de IA "${env.AI_PROVIDER}" ainda não possui adaptador implementado.`,
  )
}
