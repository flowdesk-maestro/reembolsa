import { validateExtractionResult } from './validation'
import type { AiProvider, ExpenseExtractionResult, OcrProvider, ReceiptImage } from './types'

function emptyResult(warning: string): ExpenseExtractionResult {
  return {
    merchant_name: null,
    document_date: null,
    total_amount: null,
    currency: null,
    description: null,
    suggested_category: null,
    confidence: 0,
    warnings: [warning],
  }
}

/**
 * Coordena OCR, interpretação por IA e validação (docs/02-ARQUITETURA.md
 * §3). Nunca lança: se OCR ou IA falharem, devolve uma sugestão vazia com um
 * aviso, para que o cadastro manual continue possível (docs/03, seção
 * "Comprovantes" e "Extração OCR/IA").
 */
export class ExpenseExtractionService {
  constructor(
    private readonly ocr: OcrProvider,
    private readonly ai: AiProvider,
  ) {}

  async extract(image: ReceiptImage): Promise<ExpenseExtractionResult> {
    let text: string
    try {
      const ocrResult = await this.ocr.extractText(image)
      text = ocrResult.text
    } catch (error) {
      return emptyResult(
        `Falha ao ler o comprovante (OCR "${this.ocr.name}"): ${
          error instanceof Error ? error.message : String(error)
        }. Preencha os campos manualmente.`,
      )
    }

    let raw: unknown
    try {
      raw = await this.ai.extractExpenseData({ text, image })
    } catch (error) {
      return emptyResult(
        `Falha ao interpretar o comprovante (IA "${this.ai.name}"): ${
          error instanceof Error ? error.message : String(error)
        }. Preencha os campos manualmente.`,
      )
    }

    return validateExtractionResult(raw)
  }
}
