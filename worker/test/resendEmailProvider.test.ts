import { afterEach, describe, expect, it, vi } from 'vitest'
import { ResendEmailProvider } from '../src/report/resendEmailProvider'
import type { EmailAttachment } from '../src/report/types'

const attachment: EmailAttachment = {
  filename: 'relatorio.pdf',
  contentType: 'application/pdf',
  bytes: new TextEncoder().encode('conteudo'),
}

describe('ResendEmailProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('envia o e-mail com remetente, destinatário e anexo em base64', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'abc' }) })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new ResendEmailProvider('chave-teste', 'Reembolsa <relatorios@mail.sbpj.site>')
    await provider.send({
      to: 'cliente@example.com',
      subject: 'Prestação de contas',
      text: 'Segue em anexo.',
      attachment,
    })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.resend.com/emails')
    expect(init.headers.Authorization).toBe('Bearer chave-teste')
    const body = JSON.parse(init.body)
    expect(body.from).toBe('Reembolsa <relatorios@mail.sbpj.site>')
    expect(body.to).toEqual(['cliente@example.com'])
    expect(body.subject).toBe('Prestação de contas')
    expect(body.attachments[0].filename).toBe('relatorio.pdf')
    expect(typeof body.attachments[0].content).toBe('string')
  })

  it('lança um erro legível quando a API responde com falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ message: 'domain is not verified' }),
      }),
    )

    const provider = new ResendEmailProvider('chave-invalida', 'Reembolsa <relatorios@mail.sbpj.site>')
    await expect(
      provider.send({ to: 'cliente@example.com', subject: 's', text: 't', attachment }),
    ).rejects.toThrow('domain is not verified')
  })
})
