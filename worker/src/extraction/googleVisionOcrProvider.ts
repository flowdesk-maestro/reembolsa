import { arrayBufferToBase64 } from './shared'
import type { OcrProvider, OcrResult, ReceiptImage } from './types'

/**
 * Adaptador real de OCR usando a Google Cloud Vision API (uma só chave de
 * app, configurada pelo Admin — nunca por cada usuário: ver docs/02 e a
 * decisão de manter o OCR como infraestrutura compartilhada, diferente da
 * chave de IA, que é por usuário). Usa DOCUMENT_TEXT_DETECTION, voltado para
 * texto denso e impresso (mais adequado a notas/recibos que TEXT_DETECTION,
 * pensado para texto esparso em fotos).
 */
export class GoogleVisionOcrProvider implements OcrProvider {
  readonly name = 'google-vision'

  constructor(private readonly apiKey: string) {}

  async extractText(image: ReceiptImage): Promise<OcrResult> {
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(this.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [
            {
              image: { content: arrayBufferToBase64(image.bytes) },
              features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
            },
          ],
        }),
      },
    )

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      throw new Error(`Google Vision API respondeu ${response.status}: ${body.slice(0, 300)}`)
    }

    const data = (await response.json()) as {
      responses?: { fullTextAnnotation?: { text?: string }; error?: { message?: string } }[]
    }
    const result = data.responses?.[0]
    if (result?.error) {
      throw new Error(`Google Vision API: ${result.error.message ?? 'erro desconhecido'}`)
    }

    return { text: result?.fullTextAnnotation?.text ?? '', confidence: null }
  }
}
