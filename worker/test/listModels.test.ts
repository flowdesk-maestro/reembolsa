import { afterEach, describe, expect, it, vi } from 'vitest'
import { listModelsFor } from '../src/settings/listModels'

describe('listModelsFor', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lista modelos da Anthropic', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: 'claude-haiku-5-5', display_name: 'Claude Haiku 5.5' }],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const models = await listModelsFor('anthropic', 'sk-ant-xxx')

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/models?limit=1000',
      expect.objectContaining({ headers: expect.objectContaining({ 'x-api-key': 'sk-ant-xxx' }) }),
    )
    expect(models).toEqual([{ id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' }])
  })

  it('lista modelos da OpenAI e remove modelos óbvios de não-chat', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { id: 'gpt-5.1-mini', created: 200 },
          { id: 'whisper-1', created: 100 },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const models = await listModelsFor('openai', 'sk-xxx')

    expect(models).toEqual([{ id: 'gpt-5.1-mini', label: 'gpt-5.1-mini' }])
  })

  it('lista modelos da OpenRouter filtrando por suporte a imagem e marcando os gratuitos', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          {
            id: 'anthropic/claude-haiku-5-5',
            name: 'Claude Haiku 5.5',
            pricing: { prompt: '0.000001' },
            architecture: { input_modalities: ['text', 'image'] },
          },
          {
            id: 'texto/so-texto',
            name: 'Só texto',
            pricing: { prompt: '0' },
            architecture: { input_modalities: ['text'] },
          },
          {
            id: 'vendor/free-vision',
            name: 'Free Vision',
            pricing: { prompt: '0' },
            architecture: { input_modalities: ['text', 'image'] },
          },
          {
            id: 'openrouter/free',
            name: 'Free Models Router',
            pricing: { prompt: '0' },
            architecture: { input_modalities: ['text', 'image'], tokenizer: 'Router' },
          },
          {
            id: '~anthropic/claude-sonnet-latest',
            name: 'Anthropic: Claude Sonnet Latest',
            pricing: { prompt: '0.000003' },
            architecture: { input_modalities: ['text', 'image'], tokenizer: 'Router' },
          },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const models = await listModelsFor('openrouter', 'sk-or-xxx')

    expect(models.map((m) => m.id)).toEqual([
      'vendor/free-vision',
      '~anthropic/claude-sonnet-latest',
      'anthropic/claude-haiku-5-5',
    ])
    expect(models.find((m) => m.id === 'openrouter/free')).toBeUndefined()
  })

  it('lista modelos da Gemini filtrando por suporte a generateContent', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        models: [
          {
            name: 'models/gemini-2.5-flash',
            displayName: 'Gemini 2.5 Flash',
            supportedGenerationMethods: ['generateContent'],
          },
          {
            name: 'models/embedding-001',
            displayName: 'Embedding',
            supportedGenerationMethods: ['embedContent'],
          },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const models = await listModelsFor('gemini', 'AIza-xxx')

    expect(models).toEqual([{ id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' }])
  })

  it('propaga um erro com o status do provedor quando a chave é inválida', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'chave inválida' }),
    )

    await expect(listModelsFor('anthropic', 'chave-errada')).rejects.toThrow('401')
  })
})
