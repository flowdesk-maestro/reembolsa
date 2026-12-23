import { SUPPORTED_MEDIA_TYPES, arrayBufferToBase64, buildExtractionPrompt, parseJsonFromText } from './shared'
import type { AiProvider, ReceiptImage } from './types'

/**
 * Adaptador de IA usando o OpenRouter (proxy para centenas de modelos, API
 * compatível com a da OpenAI). O usuário escolhe o modelo nas
 * Configurações, no formato "fornecedor/modelo" (ex. "openai/gpt-4o-mini",
 * "anthropic/claude-haiku-5-5", "google/gemini-2.5-flash").
 */
export class OpenRouterAiProvider implements AiProvider {
  readonly name = 'openrouter'

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async extractExpenseData(input: { text: string; image: ReceiptImage }): Promise<unknown> {
    const mediaType = SUPPORTED_MEDIA_TYPES.has(input.image.contentType)
      ? input.image.contentType
      : 'image/jpeg'
    const dataUrl = `data:${mediaType};base64,${arrayBufferToBase64(input.image.bytes)}`

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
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
      throw new Error(`OpenRouter API respondeu ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const text = data.choices?.[0]?.message?.content ?? ''
    return parseJsonFromText(text)
  }
}
