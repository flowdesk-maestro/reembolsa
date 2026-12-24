import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'

function pdfMagicBytes(bytes: Uint8Array): string {
  return String.fromCharCode(...bytes.slice(0, 5))
}
import { ProviderNotConfiguredError } from '../src/errors'
import { createEmailProvider } from '../src/report/factory'
import { MockEmailProvider } from '../src/report/mockEmailProvider'
import { generateReportPdf } from '../src/report/pdf'
import type { ReportData } from '../src/report/types'
import { fakeEnv } from './env.fake'

function baseData(expenses: ReportData['expenses']): ReportData {
  return {
    professional: { email: 'profissional@example.com', full_name: 'Maria Teste' },
    client: { name: 'Cliente Debug', email: 'cliente@example.com' },
    trip: {
      purpose: 'Visita técnica',
      origin_city: null,
      origin_state: null,
      destination_city: 'Ribeirão Preto',
      destination_state: 'SP',
      start_date: '2026-12-01',
      end_date: '2026-12-10',
      status: 'closed',
      km_inicial: null,
      km_final: null,
    },
    expenses,
  }
}

describe('generateReportPdf', () => {
  it('gera um PDF válido com despesas', async () => {
    const bytes = await generateReportPdf(
      baseData([
        {
          expense_date: '2026-12-02',
          category: 'combustivel',
          establishment: 'Posto Ipiranga',
          description: 'Abastecimento',
          amount: 185.5,
          receipts: [],
        },
      ]),
    )
    expect(pdfMagicBytes(bytes)).toBe('%PDF-')
    const loaded = await PDFDocument.load(bytes)
    expect(loaded.getPageCount()).toBeGreaterThanOrEqual(1)
  })

  it('gera um PDF válido sem nenhuma despesa', async () => {
    const bytes = await generateReportPdf(baseData([]))
    expect(pdfMagicBytes(bytes)).toBe('%PDF-')
  })

  it('quebra em múltiplas páginas quando há muitas despesas', async () => {
    const expenses: ReportData['expenses'] = Array.from({ length: 60 }, (_, i) => ({
      expense_date: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      category: 'outros',
      establishment: `Estabelecimento ${i}`,
      description: 'Despesa de teste',
      amount: 10 + i,
      receipts: [],
    }))
    const bytes = await generateReportPdf(baseData(expenses))
    const loaded = await PDFDocument.load(bytes)
    expect(loaded.getPageCount()).toBeGreaterThan(1)
  })

  it('anexa o comprovante como página extra quando a despesa tem imagem', async () => {
    const onePxPng = Uint8Array.from(
      atob(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      ),
      (c) => c.charCodeAt(0),
    )
    const withoutReceipt = await generateReportPdf(
      baseData([
        {
          expense_date: '2026-12-02',
          category: 'combustivel',
          establishment: 'Posto Ipiranga',
          description: 'Abastecimento',
          amount: 185.5,
          receipts: [],
        },
      ]),
    )
    const withReceipt = await generateReportPdf(
      baseData([
        {
          expense_date: '2026-12-02',
          category: 'combustivel',
          establishment: 'Posto Ipiranga',
          description: 'Abastecimento',
          amount: 185.5,
          receipts: [{ bytes: onePxPng, contentType: 'image/png' }],
        },
      ]),
    )
    const pagesWithout = (await PDFDocument.load(withoutReceipt)).getPageCount()
    const pagesWith = (await PDFDocument.load(withReceipt)).getPageCount()
    expect(pagesWith).toBe(pagesWithout + 2)
  })
})

describe('MockEmailProvider', () => {
  it('nunca envia de verdade: sempre lança', async () => {
    await expect(
      new MockEmailProvider().send({
        to: 'x@example.com',
        subject: 'teste',
        text: 'teste',
        attachment: { filename: 'a.pdf', contentType: 'application/pdf', bytes: new Uint8Array() },
      }),
    ).rejects.toThrow('Nenhum provedor de e-mail real')
  })
})

describe('createEmailProvider', () => {
  it('usa o adaptador mock quando EMAIL_PROVIDER está vazio', () => {
    expect(createEmailProvider(fakeEnv()).name).toBe('mock')
  })

  it('recusa um provedor de e-mail desconhecido', () => {
    expect(() => createEmailProvider(fakeEnv({ EMAIL_PROVIDER: 'sendgrid' }))).toThrow(
      ProviderNotConfiguredError,
    )
  })

  it('usa o adaptador da Resend quando configurado com chave e remetente', () => {
    const provider = createEmailProvider(
      fakeEnv({ EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'chave', EMAIL_FROM: 'a@b.com' }),
    )
    expect(provider.name).toBe('resend')
  })

  it('recusa o provedor "resend" sem EMAIL_API_KEY configurada', () => {
    expect(() =>
      createEmailProvider(fakeEnv({ EMAIL_PROVIDER: 'resend', EMAIL_FROM: 'a@b.com' })),
    ).toThrow(ProviderNotConfiguredError)
  })

  it('recusa o provedor "resend" sem EMAIL_FROM configurado', () => {
    expect(() =>
      createEmailProvider(fakeEnv({ EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'chave' })),
    ).toThrow(ProviderNotConfiguredError)
  })
})
