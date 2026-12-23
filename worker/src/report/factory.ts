import type { Env } from '../env'
import { ProviderNotConfiguredError } from '../errors'
import { MockEmailProvider } from './mockEmailProvider'
import type { EmailProvider } from './types'

/**
 * Seleciona o adaptador por configuração (EMAIL_PROVIDER), nunca por um nome
 * de fornecedor hardcoded na lógica de negócio (docs/02-ARQUITETURA.md: "Resend
 * ou alternativa equivalente", sem acoplamento). Hoje só existe o adaptador
 * "mock": conectar um provedor real (Resend ou outro) é adicionar um novo
 * arquivo aqui e um `case` a mais nesta fábrica.
 */
export function createEmailProvider(env: Env): EmailProvider {
  const provider = (env.EMAIL_PROVIDER ?? '').trim().toLowerCase()

  if (!provider || provider === 'mock') {
    return new MockEmailProvider()
  }

  throw new ProviderNotConfiguredError(
    `Provedor de e-mail "${env.EMAIL_PROVIDER}" ainda não possui adaptador implementado.`,
  )
}
