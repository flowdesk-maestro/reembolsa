import { SUPPORTED_MEDIA_TYPES, arrayBufferToBase64, buildExtractionPrompt, parseJsonFromText } from './shared'
import type { AiProvider, ReceiptImage } from './types'

/**
 * Adaptador de IA usando a OpenAI (visão multimodal via Chat Completions).
 * O modelo é sempre informado pelo usuário nas Configurações: não há um
 * modelo padrão seguro o suficiente para presumir aqui.
 */
export class OpenAiAiProvider implements AiProvider {
  readonly name = 'openai'

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async extractExpenseData(input: { text: string; image: ReceiptImage }): Promise<unknown> {
    const mediaType = SUPPORTED_MEDIA_TYPES.has(input.image.contentType)
      ? input.image.contentType
      : 'image/jpeg'
    const dataUrl = `data:${mediaType};base64,${arrayBufferToBase64(input.image.bytes)}`

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model.trim(),
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: buildExtractionPrompt(input.text) },
              { type: 'image_url', image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`OpenAI API respondeu ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const text = data.choices?.[0]?.message?.content ?? ''
    return parseJsonFromText(text)
  }
}
