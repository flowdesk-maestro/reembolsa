import type { ExpenseCategory } from '../expenses/types'

export type Receipt = {
  id: string
  expense_id: string
  storage_path: string
  uploaded_at: string
  expires_at: string
  deleted_at: string | null
}

/**
 * Sugestão de extração OCR/IA de um comprovante (docs/02-ARQUITETURA.md §3).
 * Nunca é aplicada automaticamente: o usuário revisa e corrige antes de
 * salvar na despesa.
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
