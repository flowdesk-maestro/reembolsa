import { createClient } from '@neondatabase/neon-js'
import { BetterAuthReactAdapter } from '@neondatabase/neon-js/auth/react/adapters'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL

export const isNeonConfigured = Boolean(authUrl && dataApiUrl)

// Em desenvolvimento sem credenciais configuradas, evita quebrar o app:
// a tela de configuração ausente (ConfigMissing) é exibida antes de qualquer
// chamada usar este cliente.
export const neon = createClient({
  auth: {
    url: authUrl || 'https://placeholder.invalid',
    adapter: BetterAuthReactAdapter(),
  },
  dataApi: {
    url: dataApiUrl || 'https://placeholder.invalid',
  },
})

// Usado pelas chamadas ao Worker (upload de comprovantes, extração e
// relatório), que exigem o JWT da Neon Auth no cabeçalho Authorization.
export async function getAccessToken(): Promise<string> {
  const { data, error } = await neon.auth.getSession()
  if (error) throw error
  const token = data?.session?.token
  if (!token) throw new Error('Usuário não autenticado.')
  return token
}
