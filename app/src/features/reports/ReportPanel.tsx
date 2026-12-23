import { useEffect, useState } from 'react'
import type { Trip } from '../trips/types'
import { downloadReportPdf, listReportDeliveries, sendReportEmail } from './reportsApi'
import type { ReportDelivery } from './types'

type ReportPanelProps = {
  trip: Trip
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('pt-BR')
}

function statusLabel(delivery: ReportDelivery): string {
  if (delivery.status === 'sent') return 'Enviado'
  if (delivery.status === 'failed') return 'Falhou'
  return 'Pendente'
}

function statusClasses(delivery: ReportDelivery): string {
  if (delivery.status === 'sent') return 'stamp-sent'
  if (delivery.status === 'failed') return 'stamp-failed'
  return 'stamp-pending'
}

export function ReportPanel({ trip }: ReportPanelProps) {
  const [deliveries, setDeliveries] = useState<ReportDelivery[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    listReportDeliveries(trip.id)
      .then((data) => {
        if (!cancelled) setDeliveries(data)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Erro ao carregar o histórico.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [trip.id])

  const handleDownload = async () => {
    setDownloadError(null)
    setDownloading(true)
    try {
      await downloadReportPdf(trip.id, trip.purpose)
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : 'Erro ao gerar o PDF.')
    } finally {
      setDownloading(false)
    }
  }

  const handleSend = async () => {
    setSendError(null)
    setSending(true)
    try {
      const delivery = await sendReportEmail(trip.id)
      setDeliveries((current) => [delivery, ...current])
      if (delivery.status === 'failed' && delivery.error_message) {
        setSendError(delivery.error_message)
      }
    } catch (error) {
      setSendError(error instanceof Error ? error.message : 'Erro ao enviar o relatório.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-3 ticket p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-ink-900">Relatório</h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="btn-secondary btn-sm disabled:opacity-60"
          >
            {downloading ? 'Gerando...' : 'Baixar PDF'}
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="btn-primary btn-sm disabled:opacity-60"
          >
            {sending ? 'Enviando...' : 'Enviar por e-mail'}
          </button>
        </div>
      </div>

      {downloadError && (
        <p role="alert" className="text-xs text-red-600">
          {downloadError}
        </p>
      )}
      {sendError && (
        <p role="alert" className="text-xs text-red-600">
          {sendError}
        </p>
      )}

      <div>
        <h4 className="text-xs font-semibold text-ink-500">Histórico de envios</h4>
        {loading && <p className="mt-1 text-xs text-ink-400">Carregando...</p>}
        {loadError && (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {loadError}
          </p>
        )}
        {!loading && !loadError && deliveries.length === 0 && (
          <p className="mt-1 text-xs text-ink-400">Nenhum envio registrado ainda.</p>
        )}
        {!loading && !loadError && deliveries.length > 0 && (
          <ul className="mt-1 space-y-1">
            {deliveries.map((delivery) => (
              <li key={delivery.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-500">
                  {formatDateTime(delivery.sent_at ?? delivery.generated_at)}
                  {delivery.status === 'failed' && delivery.error_message && (
                    <span className="block text-red-600">{delivery.error_message}</span>
                  )}
                </span>
                <span className={statusClasses(delivery)}>{statusLabel(delivery)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
