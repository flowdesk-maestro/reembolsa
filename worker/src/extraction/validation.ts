import { EXPENSE_CATEGORIES, type ExpenseCategory, type ExpenseExtractionResult } from './types'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function sanitizeText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, maxLength)
}

function sanitizeDate(value: unknown, warnings: string[]): string | null {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    if (value !== null && value !== undefined) {
      warnings.push('Data do documento não reconhecida; preencha manualmente.')
    }
    return null
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) {
    warnings.push('Data do documento inválida; preencha manualmente.')
    return null
  }
  return value
}

function sanitizeAmount(value: unknown, warnings: string[]): number | null {
  const amount = typeof value === 'number' ? value : Number(value)
  if (typeof value !== 'number' && typeof value !== 'string') {
    return null
  }
  if (!Number.isFinite(amount) || amount < 0) {
    warnings.push('Valor do documento não reconhecido; preencha manualmente.')
    return null
  }
  return Math.round(amount * 100) / 100
}

function sanitizeCategory(value: unknown, warnings: string[]): ExpenseCategory | null {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase() as ExpenseCategory
  if (!EXPENSE_CATEGORIES.includes(normalized)) {
    warnings.push(`Categoria sugerida "${value}" não reconhecida; escolha manualmente.`)
    return null
  }
  return normalized
}

function sanitizeConfidence(value: unknown): number {
  const confidence = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(confidence)) return 0
  return Math.min(1, Math.max(0, confidence))
}

function sanitizeWarnings(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

/**
 * Nunca confia cegamente na saída do provedor de IA (conforme
 * docs/02-ARQUITETURA.md §3): valida tipos, datas e campos antes de
 * repassar a sugestão ao frontend para revisão do usuário.
 */
export function validateExtractionResult(raw: unknown): ExpenseExtractionResult {
  const warnings: string[] = []
  const input = isRecord(raw) ? raw : {}

  if (!isRecord(raw)) {
    warnings.push('Resposta do provedor de IA em formato inesperado; preencha manualmente.')
  }

  const result: ExpenseExtractionResult = {
    merchant_name: sanitizeText(input.merchant_name, 200),
    document_date: sanitizeDate(input.document_date, warnings),
    total_amount: sanitizeAmount(input.total_amount, warnings),
    currency: sanitizeText(input.currency, 10) ?? 'BRL',
    description: sanitizeText(input.description, 500),
    suggested_category: sanitizeCategory(input.suggested_category, warnings),
    confidence: sanitizeConfidence(input.confidence),
    warnings: [...sanitizeWarnings(input.warnings), ...warnings],
  }

  return result
}
