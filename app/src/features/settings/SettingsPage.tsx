import { useEffect, useState, type FormEvent } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { deleteAiCredentials, getAiCredentials, listAiModels, saveAiCredentials } from './settingsApi'
import { AI_PROVIDERS, type AiCredentialsStatus, type AiModelOption, type AiProviderId } from './types'

export function SettingsPage() {
  const [status, setStatus] = useState<AiCredentialsStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [provider, setProvider] = useState<AiProviderId>('anthropic')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [removeError, setRemoveError] = useState<string | null>(null)

  const [modelOptions, setModelOptions] = useState<AiModelOption[] | null>(null)
  const [loadingModels, setLoadingModels] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    getAiCredentials()
      .then((data) => {
        if (cancelled) return
        setStatus(data)
        if (data) {
          setProvider(data.provider)
          setModel(data.model ?? '')
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Erro ao carregar as configurações.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const selectedProvider = AI_PROVIDERS.find((option) => option.id === provider)!

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setFormError(null)

    try {
      const saved = await saveAiCredentials({ provider, api_key: apiKey, model })
      setStatus(saved)
      setApiKey('')
      setModel(saved.model ?? '')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Erro ao salvar a chave de IA.')
    } finally {
      setSaving(false)
    }
  }

  const handleLoadModels = async () => {
    setLoadingModels(true)
    setModelsError(null)
    try {
      const models = await listAiModels(provider, apiKey)
      setModelOptions(models)
      if (models.length > 0 && !models.some((option) => option.id === model)) {
        setModel(models[0].id)
      }
    } catch (error) {
      setModelsError(error instanceof Error ? error.message : 'Erro ao consultar os modelos.')
    } finally {
      setLoadingModels(false)
    }
  }

  const handleRemove = async () => {
    setRemoveError(null)
    try {
      await deleteAiCredentials()
      setStatus(null)
      setApiKey('')
      setModel('')
    } catch (error) {
      setRemoveError(error instanceof Error ? error.message : 'Erro ao remover a chave de IA.')
    }
  }

  return (
    <section aria-labelledby="configuracoes-titulo" className="space-y-4">
      <h2 id="configuracoes-titulo" className="text-base font-semibold text-ink-900">
        Configurações
      </h2>

      <div className="ticket space-y-3 p-4">
        <div>
          <h3 className="text-sm font-bold text-ink-900">Leitura automática de comprovantes</h3>
          <p className="mt-1 text-sm text-ink-500">
            Cadastre sua própria chave de um provedor de IA para que o app sugira automaticamente
            os dados de um comprovante (estabelecimento, data, valor e categoria) ao tocar em
            "Sugerir dados". Sem uma chave, esse campo continua sempre em branco — você preenche
            manualmente.
          </p>
        </div>

        {loading && <p className="text-sm text-ink-500">Carregando...</p>}
        {loadError && (
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
        )}

        {!loading && !loadError && status && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 bg-paper px-3 py-2">
            <p className="text-sm text-ink-700">
              Chave ativa: <span className="font-semibold">{AI_PROVIDERS.find((p) => p.id === status.provider)?.label}</span>
              {status.model && <> · modelo {status.model}</>} · terminada em{' '}
              <span className="font-mono">{status.key_preview}</span>
            </p>
            <ConfirmButton label="Remover" confirmLabel="Confirmar?" onConfirm={() => void handleRemove()} />
          </div>
        )}
        {removeError && (
          <p role="alert" className="text-sm text-red-600">
            {removeError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 border-t border-ink-200 pt-3">
          <div>
            <label htmlFor="ai-provider" className="field-label">
              Provedor
            </label>
            <select
              id="ai-provider"
              value={provider}
              onChange={(event) => {
                setProvider(event.target.value as AiProviderId)
                setModelOptions(null)
                setModelsError(null)
              }}
              className="field-input"
            >
              {AI_PROVIDERS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ai-api-key" className="field-label">
              Chave de API
            </label>
            <input
              id="ai-api-key"
              type="password"
              autoComplete="off"
              required
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={status ? 'Digite para substituir a chave atual' : 'sk-...'}
              className="field-input"
            />
          </div>

          <div>
            <div className="flex items-end justify-between gap-2">
              <label htmlFor="ai-model" className="field-label">
                Modelo {provider === 'anthropic' ? '(opcional)' : ''}
              </label>
              <button
                type="button"
                onClick={() => void handleLoadModels()}
                disabled={!apiKey.trim() || loadingModels}
                className="mb-1 text-xs font-semibold text-brand-700 underline disabled:opacity-50"
              >
                {loadingModels ? 'Buscando...' : 'Ver modelos disponíveis'}
              </button>
            </div>

            {modelOptions && modelOptions.length > 0 ? (
              <>
                <select
                  id="ai-model"
                  required={provider !== 'anthropic'}
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  className="field-input"
                >
                  {provider === 'anthropic' && <option value="">(padrão: claude-haiku-5-5)</option>}
                  {modelOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                      {option.free ? ' (grátis)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setModelOptions(null)}
                  className="mt-1 text-xs text-ink-400 underline"
                >
                  Digitar manualmente
                </button>
              </>
            ) : (
              <input
                id="ai-model"
                type="text"
                required={provider !== 'anthropic'}
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder={selectedProvider.modelPlaceholder}
                className="field-input"
              />
            )}

            {modelsError && (
              <p role="alert" className="mt-1 text-sm text-red-600">
                {modelsError}
              </p>
            )}
            {modelOptions && modelOptions.length === 0 && (
              <p className="mt-1 text-sm text-ink-500">
                Nenhum modelo com suporte a imagem foi encontrado para essa chave.
              </p>
            )}
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-600">
              {formError}
            </p>
          )}

          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Salvando...' : 'Salvar chave de IA'}
          </button>
        </form>

        <p className="text-xs text-ink-400">
          Sua chave é criptografada antes de ser armazenada e nunca é exibida de volta — só os 4
          últimos caracteres aparecem aqui, para conferência. O uso é cobrado pelo próprio
          provedor escolhido, diretamente na sua conta.
        </p>
      </div>
    </section>
  )
}
