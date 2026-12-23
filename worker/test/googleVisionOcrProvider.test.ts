import { afterEach, describe, expect, it, vi } from 'vitest'
import { GoogleVisionOcrProvider } from '../src/extraction/googleVisionOcrProvider'
import type { ReceiptImage } from '../src/extraction/types'

const image: ReceiptImage = { bytes: new ArrayBuffer(0), contentType: 'image/jpeg' }

describe('GoogleVisionOcrProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('envia a imagem em base64 e devolve o texto do fullTextAnnotation', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        responses: [{ fullTextAnnotation: { text: 'POSTO IPIRANGA\nTOTAL 185,50' } }],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const provider = new GoogleVisionOcrProvider('chave-teste')
    const result = await provider.extractText(image)

    expect(result).toEqual({ text: 'POSTO IPIRANGA\nTOTAL 185,50', confidence: null })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://vision.googleapis.com/v1/images:annotate?key=chave-teste')
    const body = JSON.parse(init.body)
    expect(body.requests[0].features[0].type).toBe('DOCUMENT_TEXT_DETECTION')
  })

  it('devolve texto vazio quando nenhum texto é detectado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ responses: [{}] }) }))

    const provider = new GoogleVisionOcrProvider('chave-teste')
    const result = await provider.extractText(image)

    expect(result).toEqual({ text: '', confidence: null })
  })

  it('lança um erro legível quando a API HTTP responde com falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 403, text: async () => 'chave inválida' }),
    )

    const provider = new GoogleVisionOcrProvider('chave-invalida')
    await expect(provider.extractText(image)).rejects.toThrow('403')
  })

  it('lança um erro legível quando a API responde 200 mas com erro no corpo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ responses: [{ error: { message: 'Imagem inválida' } }] }),
      }),
    )

    const provider = new GoogleVisionOcrProvider('chave-teste')
    await expect(provider.extractText(image)).rejects.toThrow('Imagem inválida')
  })
})
