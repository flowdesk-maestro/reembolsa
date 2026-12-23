import { describe, expect, it } from 'vitest'
import { createAiProvider, createOcrProvider } from '../src/extraction/factory'
import { MockAiProvider, MockOcrProvider } from '../src/extraction/mockProviders'
import { ExpenseExtractionService } from '../src/extraction/service'
import type { AiProvider, OcrProvider, ReceiptImage } from '../src/extraction/types'
import { validateExtractionResult } from '../src/extraction/validation'
import { ProviderNotConfiguredError } from '../src/errors'
import { fakeEnv } from './env.fake'

const image: ReceiptImage = { bytes: new ArrayBuffer(0), contentType: 'image/jpeg' }

describe('validateExtractionResult', () => {
  it('sanitiza uma saída de IA válida', () => {
    const result = validateExtractionResult({
      merchant_name: '  Posto Ipiranga  ',
      document_date: '2026-12-01',
      total_amount: '185.5',
      currency: 'BRL',
      description: 'Abastecimento',
      suggested_category: 'COMBUSTIVEL',
      confidence: 0.9,
      warnings: [],
    })

    expect(result.merchant_name).toBe('Posto Ipiranga')
    expect(result.document_date).toBe('2026-12-01')
    expect(result.total_amount).toBe(185.5)
    expect(result.suggested_category).toBe('combustivel')
    expect(result.warnings).toEqual([])
  })

  it('rejeita uma data inválida com um aviso', () => {
    const result = validateExtractionResult({ document_date: '31/12/2026' })
    expect(result.document_date).toBeNull()
    expect(result.warnings.length).toBe(1)
  })

  it('rejeita um valor negativo com um aviso', () => {
    const result = validateExtractionResult({ total_amount: -10 })
    expect(result.total_amount).toBeNull()
    expect(result.warnings.length).toBe(1)
  })

  it('rejeita uma categoria desconhecida com um aviso', () => {
    const result = validateExtractionResult({ suggested_category: 'viagem-espacial' })
    expect(result.suggested_category).toBeNull()
    expect(result.warnings.length).toBe(1)
  })

  it('lida com uma entrada que não é um objeto', () => {
    const result = validateExtractionResult('não é json')
    expect(result.merchant_name).toBeNull()
    expect(result.warnings.length).toBe(1)
  })
})

describe('ExpenseExtractionService', () => {
  it('devolve a sugestão mock de ponta a ponta', async () => {
    const service = new ExpenseExtractionService(new MockOcrProvider(), new MockAiProvider())
    const result = await service.extract(image)
    expect(result.merchant_name).toBeNull()
    expect(result.warnings.length).toBeGreaterThan(0)
  })

  it('nunca lança quando o OCR falha', async () => {
    const failingOcr: OcrProvider = {
      name: 'falho',
      extractText: async () => {
        throw new Error('limite excedido')
      },
    }
    const service = new ExpenseExtractionService(failingOcr, new MockAiProvider())
    const result = await service.extract(image)
    expect(result.warnings[0]).toContain('OCR')
  })

  it('nunca lança quando a IA falha', async () => {
    const failingAi: AiProvider = {
      name: 'falho',
      extractExpenseData: async () => {
        throw new Error('indisponível')
      },
    }
    const service = new ExpenseExtractionService(new MockOcrProvider(), failingAi)
    const result = await service.extract(image)
    expect(result.warnings[0]).toContain('IA')
  })
})

describe('createOcrProvider / createAiProvider', () => {
  it('usa o adaptador mock quando o provedor está vazio', () => {
    expect(createOcrProvider(fakeEnv()).name).toBe('mock')
    expect(createAiProvider(fakeEnv()).name).toBe('mock')
  })

  it('usa o adaptador mock quando o provedor é "mock" (case-insensitive)', () => {
    expect(createOcrProvider(fakeEnv({ OCR_PROVIDER: 'MOCK' })).name).toBe('mock')
  })

  it('recusa um provedor de OCR desconhecido', () => {
    expect(() => createOcrProvider(fakeEnv({ OCR_PROVIDER: 'google-vision' }))).toThrow(
      ProviderNotConfiguredError,
    )
  })

  it('recusa um provedor de IA desconhecido', () => {
    expect(() => createAiProvider(fakeEnv({ AI_PROVIDER: 'openrouter' }))).toThrow(
      ProviderNotConfiguredError,
    )
  })
})
