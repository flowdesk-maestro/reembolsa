export type ExpenseCategory =
  | 'alimentacao'
  | 'hospedagem'
  | 'combustivel'
  | 'pedagios'
  | 'estacionamento'
  | 'transporte'
  | 'outros'

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'alimentacao',
  'hospedagem',
  'combustivel',
  'pedagios',
  'estacionamento',
  'transporte',
  'outros',
]

export type ReceiptImage = {
  bytes: ArrayBuffer
  contentType: string
}

export type OcrResult = {
  text: string
  confidence: number | null
}

/**
 * Contrato de saída conforme docs/02-ARQUITETURA.md §3. Sempre uma sugestão:
 * o usuário revisa e confirma antes de criar/alterar uma despesa.
 */
export type ExpenseExtractionResult = {
  merchant_name: string | null
  document_date: string | null
  total_amount: number | null
  currency: string | null
  description: string | null
  suggested_category: ExpenseCategory | null
  confidence: number
  warnings: string[]
}

export interface OcrProvider {
  readonly name: string
  extractText(image: ReceiptImage): Promise<OcrResult>
}

export interface AiProvider {
  readonly name: string
  extractExpenseData(input: { text: string; image: ReceiptImage }): Promise<unknown>
}
