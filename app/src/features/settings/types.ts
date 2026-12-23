export type AiProviderId = 'anthropic' | 'openai' | 'openrouter' | 'gemini'

export const AI_PROVIDERS: { id: AiProviderId; label: string; modelPlaceholder: string }[] = [
  { id: 'anthropic', label: 'Anthropic (Claude)', modelPlaceholder: 'claude-haiku-5-5 (padrão se vazio)' },
  { id: 'openai', label: 'OpenAI', modelPlaceholder: 'ex.: gpt-5.1-mini' },
  { id: 'openrouter', label: 'OpenRouter', modelPlaceholder: 'ex.: anthropic/claude-haiku-5-5' },
  { id: 'gemini', label: 'Google Gemini', modelPlaceholder: 'ex.: gemini-2.5-flash' },
]

export type AiCredentialsStatus = {
  provider: AiProviderId
  model: string | null
  key_preview: string
}

export type AiModelOption = { id: string; label: string; free?: boolean }
