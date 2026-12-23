import type { Env } from '../src/env'

export function fakeEnv(overrides: Partial<Env> = {}): Env {
  return {
    ALLOWED_ORIGIN: 'http://localhost:5173',
    NEON_DATA_API_URL: '',
    NEON_AUTH_BASE_URL: '',
    NEON_AUTH_JWKS_URL: '',
    DATABASE_URL: '',
    INTERNAL_CLEANUP_SECRET: '',
    ADMIN_EMAIL: '',
    RECEIPTS_BUCKET: {} as never,
    OCR_PROVIDER: '',
    OCR_API_KEY: '',
    AI_PROVIDER: '',
    AI_API_KEY: '',
    AI_MODEL: '',
    EMAIL_PROVIDER: '',
    EMAIL_API_KEY: '',
    EMAIL_FROM: '',
    ...overrides,
  }
}
