import { SUPPORTED_MEDIA_TYPES, arrayBufferToBase64, buildExtractionPrompt, parseJsonFromText } from './shared'
import type { AiProvider, ReceiptImage } from './types'

const ANTHROPIC_VERSION = '2026-10-21'
const DEFAULT_MODEL = 'claude-haiku-5-5'

/**
 * Adaptador real de IA usando a Claude API (visão multimodal): lê a imagem
 * do comprovante diretamente e já devolve os campos estruturados em uma
 * única chamada, sem depender de um passo de OCR separado (permitido por
 * docs/02-ARQUITETURA.md §3, que admite a IA receber a imagem quando
 * necessário). A chave é a do próprio usuário (ver src/settings/).
 */
export class AnthropicAiProvider implements AiProvider {
  readonly name = 'anthropic'

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async extractExpenseData(input: { text: string; image: ReceiptImage }): Promise<unknown> {
    const mediaType = SUPPORTED_MEDIA_TYPES.has(input.image.contentType)
      ? input.image.contentType
      : 'image/jpeg'

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model?.trim() || DEFAULT_MODEL,
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mediaType,
                  data: arrayBufferToBase64(input.image.bytes),
                },
              },
              { type: 'text', text: buildExtractionPrompt(input.text) },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`Claude API respondeu ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = (await response.json()) as { content?: { type: string; text?: string }[] }
    const text = data.content?.find((block) => block.type === 'text')?.text ?? ''
    return parseJsonFromText(text)
  }
}
