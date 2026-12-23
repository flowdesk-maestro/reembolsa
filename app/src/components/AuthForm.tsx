import { useState, type FormEvent } from 'react'
import { neon } from '../lib/neonClient'

type Mode = 'sign-in' | 'sign-up'

export function AuthForm() {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setInfoMessage(null)

    if (mode === 'sign-up' && !acceptedTerms) {
      setErrorMessage('É preciso aceitar os Termos de Uso e a Política de Privacidade para criar uma conta.')
      return
    }

    setLoading(true)

    if (mode === 'sign-in') {
      const { error } = await neon.auth.signIn.email({ email, password })
      if (error) setErrorMessage(error.message ?? 'Erro ao entrar.')
    } else {
      const { data, error } = await neon.auth.signUp.email({ email, password, name })
      if (error) {
        setErrorMessage(error.message ?? 'Erro ao criar a conta.')
      } else if (data.user && !data.token) {
        setInfoMessage('Verifique seu e-mail para confirmar o cadastro antes de entrar.')
      }
    }

    setLoading(false)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-brand-800 lg:flex-row">
      <div className="relative flex flex-col items-center gap-4 overflow-hidden px-6 pb-16 pt-16 text-center text-white lg:w-1/2 lg:items-start lg:justify-center lg:px-16 lg:pb-16 lg:pt-16 lg:text-left">
        <svg
          viewBox="0 0 320 320"
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-10 hidden h-80 w-80 text-brand-500/20 lg:block"
        >
          <path
            d="M20 260 C 110 230, 150 120, 300 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="1 11"
            strokeLinecap="round"
          />
          <circle cx="20" cy="260" r="4" fill="currentColor" />
          <circle cx="300" cy="40" r="4" fill="currentColor" />
        </svg>

        <img
          src="/favicon.svg"
          alt=""
          width={60}
          height={60}
          className="rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.25)] lg:h-16 lg:w-16"
        />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight lg:text-5xl">Reembolsa</h1>
          <p className="mt-2 text-balance text-sm text-brand-100 lg:mt-4 lg:max-w-sm lg:text-base">
            Controle suas viagens, despesas e recibos em um só lugar — e gere a prestação de
            contas em poucos cliques.
          </p>
        </div>
      </div>

      <div className="flex-1 rounded-t-[28px] bg-paper px-6 pb-8 pt-7 lg:flex lg:w-1/2 lg:flex-none lg:items-center lg:justify-center lg:rounded-none lg:px-16 lg:py-10">
        <div className="lg:w-full lg:max-w-sm">
          <p className="text-sm font-medium text-ink-500">
            {mode === 'sign-in' ? 'Entre com sua conta' : 'Crie sua conta'}
          </p>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            {mode === 'sign-up' && (
              <div>
                <label htmlFor="name" className="field-label">
                  Nome completo
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="field-input"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="field-label">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="field-label">
                Senha
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field-input"
              />
            </div>

            {mode === 'sign-up' && (
              <div className="flex items-start gap-2">
                <input
                  id="accept-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => setAcceptedTerms(event.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-ink-300 text-brand-700 focus:ring-brand-500"
                />
                <label htmlFor="accept-terms" className="text-sm text-ink-600">
                  Li e concordo com os{' '}
                  <a
                    href="/legal/termos.html"
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-700 underline-offset-2 hover:underline"
                  >
                    Termos de Uso
                  </a>{' '}
                  e a{' '}
                  <a
                    href="/legal/privacidade.html"
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-700 underline-offset-2 hover:underline"
                  >
                    Política de Privacidade
                  </a>
                  .
                </label>
              </div>
            )}

            {errorMessage && (
              <p role="alert" className="text-sm text-red-600">
                {errorMessage}
              </p>
            )}
            {infoMessage && <p className="text-sm text-brand-700">{infoMessage}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Enviando...' : mode === 'sign-in' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')
              setErrorMessage(null)
              setInfoMessage(null)
            }}
            className="mt-4 w-full text-center text-sm text-brand-700 underline-offset-2 hover:underline"
          >
            {mode === 'sign-in' ? 'Ainda não tem conta? Cadastre-se' : 'Já tem conta? Entrar'}
          </button>
        </div>
      </div>
    </div>
  )
}
