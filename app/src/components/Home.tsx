import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { AdminPage } from '../features/admin/AdminPage'
import { ClientsPage } from '../features/clients/ClientsPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TripsPage } from '../features/trips/TripsPage'

type Tab = 'clients' | 'trips' | 'admin' | 'settings'

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL

export function Home() {
  const { user, signOut } = useAuth()
  const [tab, setTab] = useState<Tab>('trips')
  const isAdmin = Boolean(
    ADMIN_EMAIL && user?.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  )

  return (
    <div className="min-h-dvh bg-brand-50">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col sm:max-w-2xl">
        <header className="bg-brand-800 px-5 pb-7 pt-8 text-white sm:rounded-b-[28px]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img src="/favicon.svg" alt="" width={30} height={30} className="rounded-lg" />
              <h1 className="text-xl font-bold tracking-tight">Reembolsa</h1>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="shrink-0 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              Sair
            </button>
          </div>
          <p className="mt-3 text-sm text-brand-100">Conectado como {user?.email}</p>
        </header>

        <nav
          className="-mt-4 flex gap-1 self-center rounded-xl border border-ink-200/80 bg-paper p-1 text-sm shadow-[0_6px_16px_rgba(26,33,29,0.08)]"
          aria-label="Seções"
        >
          <button
            type="button"
            onClick={() => setTab('trips')}
            aria-current={tab === 'trips' ? 'page' : undefined}
            className={`rounded-lg px-4 py-1.5 font-semibold transition ${
              tab === 'trips' ? 'bg-brand-800 text-white' : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            Viagens
          </button>
          <button
            type="button"
            onClick={() => setTab('clients')}
            aria-current={tab === 'clients' ? 'page' : undefined}
            className={`rounded-lg px-4 py-1.5 font-semibold transition ${
              tab === 'clients' ? 'bg-brand-800 text-white' : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            Clientes
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            aria-current={tab === 'settings' ? 'page' : undefined}
            className={`rounded-lg px-4 py-1.5 font-semibold transition ${
              tab === 'settings' ? 'bg-brand-800 text-white' : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            Configurações
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setTab('admin')}
              aria-current={tab === 'admin' ? 'page' : undefined}
              className={`rounded-lg px-4 py-1.5 font-semibold transition ${
                tab === 'admin' ? 'bg-brand-800 text-white' : 'text-ink-500 hover:text-ink-900'
              }`}
            >
              Admin
            </button>
          )}
        </nav>

        <main className="flex-1 space-y-6 px-5 py-6">
          {tab === 'trips' && <TripsPage />}
          {tab === 'clients' && <ClientsPage />}
          {tab === 'settings' && <SettingsPage />}
          {tab === 'admin' && isAdmin && <AdminPage />}
        </main>

        <footer className="px-5 pb-6 text-center text-xs text-ink-400">Reembolsa</footer>
      </div>
    </div>
  )
}
