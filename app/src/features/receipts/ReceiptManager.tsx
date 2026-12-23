import { useEffect, useRef, useState } from 'react'
import { CATEGORY_LABELS, type Expense } from '../expenses/types'
import { formatCurrency } from '../expenses/totals'
import { extractReceiptData, fetchReceiptObjectUrl, listReceipts, uploadReceipt } from './receiptsApi'
import type { ExpenseExtractionResult, Receipt } from './types'

type ReceiptManagerProps = {
  expense: Expense
  onApplySuggestion: (expense: Expense, suggestion: ExpenseExtractionResult) => void
}

function formatDateTime(value: string): string {
  const date = new Date(value)
  return date.toLocaleDateString('pt-BR')
}

function formatSuggestedDate(value: string): string {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

function confidenceLabel(confidence: number): string {
  if (confidence >= 0.75) return 'alta'
  if (confidence >= 0.4) return 'média'
  return 'baixa'
}

export function ReceiptManager({ expense, onApplySuggestion }: ReceiptManagerProps) {
  const expenseId = expense.id
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [viewError, setViewError] = useState<string | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [extractingId, setExtractingId] = useState<string | null>(null)
  const [extractError, setExtractError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<ExpenseExtractionResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false

    listReceipts(expenseId)
      .then((data) => {
        if (!cancelled) setReceipts(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : 'Erro ao carregar os comprovantes.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [expenseId])

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploading(true)
    setUploadError(null)
    try {
      const receipt = await uploadReceipt(expenseId, file)
      setReceipts((current) => [receipt, ...current])
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Erro ao enviar o comprovante.')
    } finally {
      setUploading(false)
    }
  }

  const handleView = async (receipt: Receipt) => {
    setViewError(null)
    setViewingId(receipt.id)
    try {
      const objectUrl = await fetchReceiptObjectUrl(receipt.id)
      window.open(objectUrl, '_blank', 'noopener,noreferrer')
    } catch (error) {
      setViewError(error instanceof Error ? error.message : 'Erro ao abrir o comprovante.')
    } finally {
      setViewingId(null)
    }
  }

  const handleExtract = async (receipt: Receipt) => {
    setExtractError(null)
    setSuggestion(null)
    setExtractingId(receipt.id)
    try {
      const result = await extractReceiptData(receipt.id)
      setSuggestion(result)
    } catch (error) {
      setExtractError(
        error instanceof Error ? error.message : 'Erro ao sugerir dados do comprovante.',
      )
    } finally {
      setExtractingId(null)
    }
  }

  return (
    <div className="mt-2 space-y-2 border-t border-ink-100 pt-2">
      {loading && <p className="text-xs text-ink-400">Carregando comprovantes...</p>}
      {loadError && (
        <p role="alert" className="text-xs text-red-600">
          {loadError}
        </p>
      )}

      {!loading && !loadError && receipts.length === 0 && (
        <p className="text-xs text-ink-400">Nenhum comprovante anexado ainda.</p>
      )}

      {!loading && !loadError && receipts.length > 0 && (
        <ul className="space-y-1">
          {receipts.map((receipt) => (
            <li key={receipt.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-500">
                Enviado em {formatDateTime(receipt.uploaded_at)} · exclusão prevista em{' '}
                {formatDateTime(receipt.expires_at)}
              </span>
              <span className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => handleView(receipt)}
                  disabled={viewingId === receipt.id}
                  className="rounded border border-ink-300 px-2 py-1 font-medium text-ink-700 hover:bg-paper-dim disabled:opacity-60"
                >
                  {viewingId === receipt.id ? 'Abrindo...' : 'Ver'}
                </button>
                <button
                  type="button"
                  onClick={() => handleExtract(receipt)}
                  disabled={extractingId === receipt.id}
                  className="rounded border border-brand-300 px-2 py-1 font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-60"
                >
                  {extractingId === receipt.id ? 'Lendo...' : 'Sugerir dados'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {viewError && (
        <p role="alert" className="text-xs text-red-600">
          {viewError}
        </p>
      )}
      {extractError && (
        <p role="alert" className="text-xs text-red-600">
          {extractError}
        </p>
      )}

      {suggestion && (
        <div className="space-y-1 rounded-lg bg-brand-50 p-3 text-xs text-brand-900">
          <p className="font-semibold">
            Sugestão (confiança {confidenceLabel(suggestion.confidence)}) — confira antes de usar:
          </p>
          <ul className="list-inside list-disc space-y-0.5">
            <li>Estabelecimento: {suggestion.merchant_name ?? 'não reconhecido'}</li>
            <li>
              Data:{' '}
              {suggestion.document_date ? formatSuggestedDate(suggestion.document_date) : 'não reconhecida'}
            </li>
            <li>
              Valor: {suggestion.total_amount !== null ? formatCurrency(suggestion.total_amount) : 'não reconhecido'}
            </li>
            <li>
              Categoria:{' '}
              {suggestion.suggested_category
                ? CATEGORY_LABELS[suggestion.suggested_category]
                : 'não reconhecida'}
            </li>
          </ul>
          {suggestion.warnings.length > 0 && (
            <ul className="list-inside list-disc space-y-0.5 text-amber-700">
              {suggestion.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => onApplySuggestion(expense, suggestion)}
            className="mt-1 rounded border border-brand-400 bg-paper px-2 py-1 font-medium text-brand-700 hover:bg-brand-100"
          >
            Usar esta sugestão para editar a despesa
          </button>
        </div>
      )}

      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={handleFileSelected}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="rounded-lg border border-brand-300 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-60"
        >
          {uploading ? 'Enviando...' : 'Anexar comprovante'}
        </button>
        {uploadError && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {uploadError}
          </p>
        )}
      </div>
    </div>
  )
}
