import { describe, expect, it, vi } from 'vitest'
import { AnthropicAiProvider } from '../src/extraction/anthropicProvider'
import { createAiProviderFor, createOcrProvider, isAiProviderId } from '../src/extraction/factory'
import { GeminiAiProvider } from '../src/extraction/geminiProvider'
import { MockAiProvider, MockOcrProvider } from '../src/extraction/mockProviders'
import { OpenAiAiProvider } from '../src/extraction/openAiProvider'
import { OpenRouterAiProvider } from '../src/extraction/openRouterProvider'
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

describe('createOcrProvider', () => {
  it('usa o adaptador mock quando o provedor está vazio', () => {
    expect(createOcrProvider(fakeEnv()).name).toBe('mock')
  })

  it('usa o adaptador mock quando o provedor é "mock" (case-insensitive)', () => {
    expect(createOcrProvider(fakeEnv({ OCR_PROVIDER: 'MOCK' })).name).toBe('mock')
  })

  it('recusa um provedor de OCR desconhecido', () => {
    expect(() => createOcrProvider(fakeEnv({ OCR_PROVIDER: 'azure' }))).toThrow(ProviderNotConfiguredError)
  })

  it('usa o adaptador da Google Vision quando configurado com uma chave', () => {
    const provider = createOcrProvider(fakeEnv({ OCR_PROVIDER: 'google-vision', OCR_API_KEY: 'chave-teste' }))
    expect(provider.name).toBe('google-vision')
  })

  it('recusa o provedor "google-vision" sem OCR_API_KEY configurada', () => {
    expect(() => createOcrProvider(fakeEnv({ OCR_PROVIDER: 'google-vision', OCR_API_KEY: '' }))).toThrow(
      ProviderNotConfiguredError,
    )
  })
})

describe('isAiProviderId / createAiProviderFor', () => {
  it('reconhece os 4 provedores suportados', () => {
    expect(isAiProviderId('anthropic')).toBe(true)
    expect(isAiProviderId('openai')).toBe(true)
    expect(isAiProviderId('openrouter')).toBe(true)
    expect(isAiProviderId('gemini')).toBe(true)
    expect(isAiProviderId('bard')).toBe(false)
  })

  it('constrói o adaptador correspondente a cada provedor', () => {
    expect(createAiProviderFor('anthropic', 'k', null).name).toBe('anthropic')
    expect(createAiProviderFor('openai', 'k', 'gpt-x').name).toBe('openai')
    expect(createAiProviderFor('openrouter', 'k', 'openai/gpt-x').name).toBe('openrouter')
    expect(createAiProviderFor('gemini', 'k', 'gemini-x').name).toBe('gemini')
  })
})

describe('AnthropicAiProvider', () => {
  it('envia a imagem como base64 e devolve o JSON da resposta', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ type: 'text', text: '{"merchant_name":"Posto Ipiranga","total_amount":185.5}' }],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new AnthropicAiProvider('sk-ant-teste', '')
    const result = await provider.extractExpenseData({ text: '', image })

    expect(result).toEqual({ merchant_name: 'Posto Ipiranga', total_amount: 185.5 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.anthropic.com/v1/messages')
    expect(init.headers['x-api-key']).toBe('sk-ant-teste')
    const body = JSON.parse(init.body)
    expect(body.model).toBe('claude-haiku-5-5')
    expect(body.messages[0].content[0].source.media_type).toBe('image/jpeg')

    vi.unstubAllGlobals()
  })

  it('lança um erro legível quando a Claude API responde com falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'chave inválida' }),
    )

    const provider = new AnthropicAiProvider('sk-ant-invalida', '')
    await expect(provider.extractExpenseData({ text: '', image })).rejects.toThrow('401')

    vi.unstubAllGlobals()
  })

  it('inclui o texto do OCR como contexto extra no prompt, quando presente', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: 'text', text: '{}' }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new AnthropicAiProvider('sk-ant-teste', '')
    await provider.extractExpenseData({ text: 'POSTO IPIRANGA\nTOTAL 185,50', image })

    const [, init] = fetchMock.mock.calls[0]
    const promptText = JSON.parse(init.body).messages[0].content[1].text
    expect(promptText).toContain('POSTO IPIRANGA')
    expect(promptText).toContain('comprovante de despesa de viagem')

    vi.unstubAllGlobals()
  })
})

describe('OpenAiAiProvider', () => {
  it('envia a imagem como data URL e devolve o JSON da resposta', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"merchant_name":"X"}' } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new OpenAiAiProvider('sk-openai-teste', 'gpt-x')
    const result = await provider.extractExpenseData({ text: '', image })

    expect(result).toEqual({ merchant_name: 'X' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.openai.com/v1/chat/completions')
    expect(init.headers.Authorization).toBe('Bearer sk-openai-teste')
    const body = JSON.parse(init.body)
    expect(body.model).toBe('gpt-x')
    expect(body.messages[0].content[1].image_url.url).toMatch(/^data:image\/jpeg;base64,/)

    vi.unstubAllGlobals()
  })
})

describe('OpenRouterAiProvider', () => {
  it('envia a requisição no formato compatível com a OpenAI', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"merchant_name":"Y"}' } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new OpenRouterAiProvider('sk-or-teste', 'openai/gpt-x')
    const result = await provider.extractExpenseData({ text: '', image })

    expect(result).toEqual({ merchant_name: 'Y' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions')
    expect(JSON.parse(init.body).model).toBe('openai/gpt-x')

    vi.unstubAllGlobals()
  })
})

describe('GeminiAiProvider', () => {
  it('envia inline_data e lê o texto da primeira candidate', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"merchant_name":"Z"}' }] } }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new GeminiAiProvider('key-gemini-teste', 'gemini-x')
    const result = await provider.extractExpenseData({ text: '', image })

    expect(result).toEqual({ merchant_name: 'Z' })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-x:generateContent')
    expect(init.headers['x-goog-api-key']).toBe('key-gemini-teste')
    expect(JSON.parse(init.body).contents[0].parts[1].inline_data.mime_type).toBe('image/jpeg')

    vi.unstubAllGlobals()
  })
})
