import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { Env } from './env'

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null
let cachedJwksUrl: string | null = null

function getJwks(env: Env) {
  if (!cachedJwks || cachedJwksUrl !== env.NEON_AUTH_JWKS_URL) {
    cachedJwks = createRemoteJWKSet(new URL(env.NEON_AUTH_JWKS_URL))
    cachedJwksUrl = env.NEON_AUTH_JWKS_URL
  }
  return cachedJwks
}

export class AuthTokenError extends Error {}

// Valida o JWT da Neon Auth localmente via JWKS (sem round-trip por
// requisição além do cache interno do jose), já que o token é autocontido.
export async function verifyUser(
  env: Env,
  token: string,
): Promise<{ id: string; email: string | null }> {
  try {
    const { payload } = await jwtVerify(token, getJwks(env), {
      issuer: new URL(env.NEON_AUTH_BASE_URL).origin,
    })
    if (!payload.sub) throw new AuthTokenError('Token sem subject.')
    return { id: payload.sub, email: typeof payload.email === 'string' ? payload.email : null }
  } catch (error) {
    if (error instanceof AuthTokenError) throw error
    throw new AuthTokenError('Token inválido ou expirado.')
  }
}
