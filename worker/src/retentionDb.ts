import { neon } from '@neondatabase/serverless'
import type { Env } from './env'

type ExpiredReceiptRow = {
  id: string
  expense_id: string
  storage_path: string
  uploaded_at: string
  expires_at: string
  deleted_at: string | null
}

// Usa DATABASE_URL (role "neondb_owner", ignora RLS) via HTTP, já que o
// Worker não abre conexão TCP — é o único ponto do sistema que precisa
// alcançar comprovantes de todos os usuários (varredura de retenção).
export async function listExpiredReceipts(env: Env): Promise<ExpiredReceiptRow[]> {
  const sql = neon(env.DATABASE_URL)
  const rows = await sql`
    SELECT id, expense_id, storage_path, uploaded_at, expires_at, deleted_at
    FROM receipts
    WHERE expires_at < now() AND deleted_at IS NULL
  `
  return rows as unknown as ExpiredReceiptRow[]
}

export async function markReceiptDeleted(env: Env, id: string): Promise<void> {
  const sql = neon(env.DATABASE_URL)
  await sql`UPDATE receipts SET deleted_at = now() WHERE id = ${id}`
}
