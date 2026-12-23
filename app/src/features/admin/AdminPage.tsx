import { useEffect, useState } from 'react'
import { deleteAdminUser, fetchAdminMetrics, fetchAdminUsers } from './adminApi'
import { ConfirmButton } from '../../components/ConfirmButton'
import { MetricsGrid } from './MetricsGrid'
import { UserDetail } from './UserDetail'
import type { AdminMetrics, AdminUser } from './types'

export function AdminPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([fetchAdminMetrics(), fetchAdminUsers()])
      .then(([metricsData, usersData]) => {
        if (!cancelled) {
          setMetrics(metricsData)
          setUsers(usersData)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao carregar o painel.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadToken])

  const reload = () => setReloadToken((n) => n + 1)

  if (loading) return <p className="text-sm text-ink-500">Carregando painel...</p>
  if (error)
    return (
      <p role="alert" className="text-sm text-red-600">
        {error}
      </p>
    )

  return (
    <section aria-labelledby="admin-titulo" className="space-y-5">
      <h2 id="admin-titulo" className="text-lg font-bold text-ink-900">
        Painel admin
      </h2>

      {metrics && <MetricsGrid metrics={metrics} />}

      <div>
        <h3 className="text-sm font-semibold text-ink-700">Usuários ({users.length})</h3>
        <ul className="mt-2 space-y-2">
          {users.map((user) => (
            <li key={user.id} className="rounded-xl border border-ink-200 bg-paper">
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="text-sm">
                  <p className="font-medium text-ink-900">{user.full_name || user.name}</p>
                  <p className="text-ink-400">{user.email}</p>
                  <p className="amount mt-1 text-xs text-ink-400">
                    {user.clients_count} cliente(s) · {user.trips_count} viagem(ns) ·{' '}
                    {user.expenses_count} despesa(s)
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expandedId === user.id ? null : user.id)}
                    className="btn-secondary btn-sm"
                  >
                    {expandedId === user.id ? 'Ocultar' : 'Ver dados'}
                  </button>
                  <ConfirmButton
                    label="Excluir usuário"
                    confirmLabel="Confirmar exclusão"
                    onConfirm={() =>
                      deleteAdminUser(user.id).then(() => {
                        if (expandedId === user.id) setExpandedId(null)
                        reload()
                      })
                    }
                  />
                </div>
              </div>
              {expandedId === user.id && (
                <div className="border-t border-ink-200 p-3">
                  <UserDetail userId={user.id} />
                </div>
              )}
            </li>
          ))}
          {users.length === 0 && <li className="text-sm text-ink-400">Nenhum usuário.</li>}
        </ul>
      </div>
    </section>
  )
}
