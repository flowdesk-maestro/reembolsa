import type { AdminMetrics } from './types'

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

export function MetricsGrid({ metrics }: { metrics: AdminMetrics }) {
  const cards: { label: string; value: string }[] = [
    { label: 'Usuários', value: String(metrics.users) },
    { label: 'Clientes', value: String(metrics.clients) },
    { label: 'Viagens abertas', value: String(metrics.trips_open) },
    { label: 'Viagens encerradas', value: String(metrics.trips_closed) },
    { label: 'Despesas', value: String(metrics.expenses_count) },
    { label: 'Total de despesas', value: formatCurrency(metrics.expenses_total) },
    { label: 'Comprovantes ativos', value: String(metrics.receipts_active) },
    { label: 'Relatórios enviados', value: String(metrics.reports_sent) },
    { label: 'Relatórios falhos', value: String(metrics.reports_failed) },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl border border-ink-200 bg-paper p-3">
          <p className="text-xs text-ink-500">{card.label}</p>
          <p className="amount mt-1 text-lg font-semibold text-ink-900">{card.value}</p>
        </div>
      ))}
    </div>
  )
}
