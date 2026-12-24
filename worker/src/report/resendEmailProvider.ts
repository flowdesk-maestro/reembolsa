import { arrayBufferToBase64 } from '../extraction/shared'
import type { EmailAttachment, EmailProvider } from './types'

export class ResendEmailProvider implements EmailProvider {
  readonly name = 'resend'

  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(input: {
    to: string
    subject: string
    text: string
    attachment: EmailAttachment
  }): Promise<void> {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        // Sem este header, requisições diretas (sem o SDK da Resend) podem
        // levar um 403 "Access denied" da proteção de bot na frente da API.
        'User-Agent': 'reembolsa-worker',
      },
      body: JSON.stringify({
        from: this.from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        attachments: [
          {
            filename: input.attachment.filename,
            content: arrayBufferToBase64(input.attachment.bytes),
          },
        ],
      }),
    })

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null
      throw new Error(`Resend API respondeu ${response.status}: ${body?.message ?? 'erro desconhecido'}`)
    }
  }
}
