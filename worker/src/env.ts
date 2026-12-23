export type Env = {
  ALLOWED_ORIGIN: string
  NEON_DATA_API_URL: string
  NEON_AUTH_BASE_URL: string
  NEON_AUTH_JWKS_URL: string
  DATABASE_URL: string
  INTERNAL_CLEANUP_SECRET: string
  ADMIN_EMAIL: string
  RECEIPTS_BUCKET: R2Bucket
  OCR_PROVIDER: string
  OCR_API_KEY: string
  AI_PROVIDER: string
  AI_API_KEY: string
  AI_MODEL: string
  EMAIL_PROVIDER: string
  EMAIL_API_KEY: string
  EMAIL_FROM: string
}
