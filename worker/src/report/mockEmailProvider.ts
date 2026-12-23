import type { EmailAttachment, EmailProvider } from './types'

/**
 * Adaptador usado quando nenhum provedor real de e-mail está configurado
 * (EMAIL_PROVIDER vazio). Nunca envia nada de verdade: lança um erro claro,
 * para que o chamador registre o envio como "failed" em vez de declarar
 * sucesso sem ter enviado (docs/03-REGRAS-DE-NEGOCIO.md, seção
 * "Encerramento e relatório": "Não declarar envio concluído se o serviço de
 * e-mail retornar erro").
 */
export class MockEmailProvider implements EmailProvider {
  readonly name = 'mock'

  async send(_input: {
    to: string
    subject: string
    text: string
    attachment: EmailAttachment
  }): Promise<void> {
    throw new Error(
      'Nenhum provedor de e-mail real configurado (EMAIL_PROVIDER). O envio não foi realizado.',
    )
  }
}
