import type { Env } from '../env'
import { ProviderNotConfiguredError } from '../errors'
import { MockEmailProvider } from './mockEmailProvider'
import { ResendEmailProvider } from './resendEmailProvider'
import type { EmailProvider } from './types'

/**
 * Seleciona o adaptador por configuração (EMAIL_PROVIDER), nunca por um nome
 * de fornecedor hardcoded na lógica de negócio (docs/02-ARQUITETURA.md: "Resend
 * ou alternativa equivalente", sem acoplamento).
 */
export function createEmailProvider(env: Env): EmailProvider {
  const provider = (env.EMAIL_PROVIDER ?? '').trim().toLowerCase()

  if (!provider || provider === 'mock') {
    return new MockEmailProvider()
  }

  if (provider === 'resend') {
    if (!env.EMAIL_API_KEY) {
      throw new ProviderNotConfiguredError('EMAIL_API_KEY não configurada para o provedor "resend".')
    }
    if (!env.EMAIL_FROM) {
      throw new ProviderNotConfiguredError('EMAIL_FROM não configurado para o provedor "resend".')
    }
    return new ResendEmailProvider(env.EMAIL_API_KEY, env.EMAIL_FROM)
  }

  throw new ProviderNotConfiguredError(
    `Provedor de e-mail "${env.EMAIL_PROVIDER}" ainda não possui adaptador implementado.`,
  )
}
