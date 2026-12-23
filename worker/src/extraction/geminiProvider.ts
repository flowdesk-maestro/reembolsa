import { SUPPORTED_MEDIA_TYPES, arrayBufferToBase64, buildExtractionPrompt, parseJsonFromText } from './shared'
import type { AiProvider, ReceiptImage } from './types'

/**
 * Adaptador de IA usando a Gemini API do Google (visão multimodal via
 * generateContent). O usuário escolhe o modelo nas Configurações (ex.
 * "gemini-2.5-flash"): não há modelo padrão presumido aqui.
 */
export class GeminiAiProvider implements AiProvider {
  readonly name = 'gemini'

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async extractExpenseData(input: { text: string; image: ReceiptImage }): Promise<unknown> {
    const mediaType = SUPPORTED_MEDIA_TYPES.has(input.image.contentType)
      ? input.image.contentType
      : 'image/jpeg'

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.model.trim(),
    )}:generateContent`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'x-goog-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: buildExtractionPrompt(input.text) },
              { inline_data: { mime_type: mediaType, data: arrayBufferToBase64(input.image.bytes) } },
            ],
          },
        ],
        generationConfig: { response_mime_type: 'application/json' },
      }),
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`Gemini API respondeu ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
    }
    const text = data.candidates?.[0]?.content?.parts?.find((part) => part.text)?.text ?? ''
    return parseJsonFromText(text)
  }
}
