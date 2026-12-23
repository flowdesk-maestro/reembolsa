import { neon } from '@neondatabase/serverless'
import type { Env } from './env'

export function isAdminEmail(env: Env, email: string | null): boolean {
  return Boolean(env.ADMIN_EMAIL && email && email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase())
}

export type AdminMetrics = {
  users: number
  clients: number
  trips_open: number
  trips_closed: number
  expenses_count: number
  expenses_total: number
  receipts_active: number
  reports_sent: number
  reports_failed: number
}

export async function getMetrics(env: Env): Promise<AdminMetrics> {
  const sql = neon(env.DATABASE_URL)
  const [row] = (await sql`
    SELECT
      (SELECT count(*) FROM neon_auth."user")::int AS users,
      (SELECT count(*) FROM public.clients)::int AS clients,
      (SELECT count(*) FROM public.trips WHERE status = 'open')::int AS trips_open,
      (SELECT count(*) FROM public.trips WHERE status = 'closed')::int AS trips_closed,
      (SELECT count(*) FROM public.expenses)::int AS expenses_count,
      (SELECT coalesce(sum(amount), 0) FROM public.expenses)::float AS expenses_total,
      (SELECT count(*) FROM public.receipts WHERE deleted_at IS NULL)::int AS receipts_active,
      (SELECT count(*) FROM public.report_deliveries WHERE status = 'sent')::int AS reports_sent,
      (SELECT count(*) FROM public.report_deliveries WHERE status = 'failed')::int AS reports_failed
  `) as unknown as AdminMetrics[]
  return row
}

export type AdminUserRow = {
  id: string
  email: string
  name: string
  full_name: string | null
  created_at: string
  clients_count: number
  trips_count: number
  expenses_count: number
}

export async function listUsers(env: Env): Promise<AdminUserRow[]> {
  const sql = neon(env.DATABASE_URL)
  const rows = await sql`
    SELECT
      u.id, u.email, u.name, p.full_name, u."createdAt" AS created_at,
      (SELECT count(*) FROM public.clients c WHERE c.user_id = u.id)::int AS clients_count,
      (SELECT count(*) FROM public.trips t WHERE t.user_id = u.id)::int AS trips_count,
      (SELECT count(*) FROM public.expenses e
         JOIN public.trips t ON t.id = e.trip_id
         WHERE t.user_id = u.id)::int AS expenses_count
    FROM neon_auth."user" u
    LEFT JOIN public.profiles p ON p.id = u.id
    ORDER BY u."createdAt" DESC
  `
  return rows as unknown as AdminUserRow[]
}

export type AdminClientRow = { id: string; name: string; email: string }
export type AdminTripRow = {
  id: string
  client_id: string
  purpose: string
  origin_city: string | null
  origin_state: string | null
  destination_city: string
  destination_state: string
  start_date: string
  end_date: string | null
  status: 'open' | 'closed'
}
export type AdminExpenseRow = {
  id: string
  trip_id: string
  establishment: string
  expense_date: string
  amount: number
  currency: string
  category: string
}

export type AdminUserDetail = {
  clients: AdminClientRow[]
  trips: AdminTripRow[]
  expenses: AdminExpenseRow[]
}

export async function getUserDetail(env: Env, userId: string): Promise<AdminUserDetail> {
  const sql = neon(env.DATABASE_URL)
  const [clients, trips, expenses] = await Promise.all([
    sql`SELECT id, name, email FROM public.clients WHERE user_id = ${userId} ORDER BY name`,
    sql`SELECT id, client_id, purpose, origin_city, origin_state, destination_city,
               destination_state, start_date, end_date, status
        FROM public.trips WHERE user_id = ${userId} ORDER BY start_date DESC`,
    sql`SELECT e.id, e.trip_id, e.establishment, e.expense_date, e.amount, e.currency, e.category
        FROM public.expenses e
        JOIN public.trips t ON t.id = e.trip_id
        WHERE t.user_id = ${userId}
        ORDER BY e.expense_date DESC`,
  ])
  return {
    clients: clients as unknown as AdminClientRow[],
    trips: trips as unknown as AdminTripRow[],
    expenses: expenses as unknown as AdminExpenseRow[],
  }
}

export async function deleteUser(env: Env, userId: string): Promise<void> {
  const sql = neon(env.DATABASE_URL)
  const receipts = (await sql`
    SELECT r.storage_path FROM public.receipts r
    JOIN public.expenses e ON e.id = r.expense_id
    JOIN public.trips t ON t.id = e.trip_id
    WHERE t.user_id = ${userId} AND r.deleted_at IS NULL
  `) as unknown as { storage_path: string }[]

  await sql`DELETE FROM neon_auth.session WHERE "userId" = ${userId}`
  await sql`DELETE FROM neon_auth.account WHERE "userId" = ${userId}`
  await sql`DELETE FROM neon_auth."user" WHERE id = ${userId}`

  for (const receipt of receipts) {
    await env.RECEIPTS_BUCKET.delete(receipt.storage_path)
  }
}

type EditableTable = 'clients' | 'trips' | 'expenses'

const EDITABLE_COLUMNS: Record<EditableTable, readonly string[]> = {
  clients: ['name', 'email'],
  trips: [
    'purpose',
    'origin_city',
    'origin_state',
    'destination_city',
    'destination_state',
    'start_date',
    'end_date',
    'status',
  ],
  expenses: [
    'establishment',
    'expense_date',
    'amount',
    'currency',
    'description',
    'category',
    'notes',
    'confirmed',
  ],
}

export async function updateRecord(
  env: Env,
  table: EditableTable,
  id: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const allowed = EDITABLE_COLUMNS[table]
  const entries = Object.entries(patch).filter(([key]) => allowed.includes(key))
  if (entries.length === 0) return

  const sql = neon(env.DATABASE_URL)
  const setClauses = entries.map(([key], i) => `${key} = $${i + 2}`).join(', ')
  const values = entries.map(([, value]) => value)
  await sql.query(
    `UPDATE public.${table} SET ${setClauses}, updated_at = now() WHERE id = $1`,
    [id, ...values],
  )
}

export async function deleteRecord(env: Env, table: EditableTable, id: string): Promise<void> {
  const sql = neon(env.DATABASE_URL)
  let receipts: { storage_path: string }[] = []
  if (table === 'expenses') {
    receipts = (await sql`
      SELECT storage_path FROM public.receipts WHERE expense_id = ${id} AND deleted_at IS NULL
    `) as unknown as { storage_path: string }[]
  } else if (table === 'trips') {
    receipts = (await sql`
      SELECT r.storage_path FROM public.receipts r
      JOIN public.expenses e ON e.id = r.expense_id
      WHERE e.trip_id = ${id} AND r.deleted_at IS NULL
    `) as unknown as { storage_path: string }[]
  }
  for (const receipt of receipts) {
    await env.RECEIPTS_BUCKET.delete(receipt.storage_path)
  }
  await sql.query(`DELETE FROM public.${table} WHERE id = $1`, [id])
}
