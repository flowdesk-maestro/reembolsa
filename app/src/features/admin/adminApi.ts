import { getAccessToken } from '../../lib/neonClient'
import type { AdminMetrics, AdminUser, AdminUserDetail } from './types'

const WORKER_URL = import.meta.env.VITE_WORKER_URL

function requireWorkerUrl(): string {
  if (!WORKER_URL) {
    throw new Error('Painel admin não está configurado (defina VITE_WORKER_URL em .env.local).')
  }
  return WORKER_URL
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? fallback
  } catch {
    return fallback
  }
}

async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const workerUrl = requireWorkerUrl()
  const token = await getAccessToken()
  return fetch(`${workerUrl}${path}`, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
}

export async function fetchAdminMetrics(): Promise<AdminMetrics> {
  const response = await adminFetch('/admin/metrics')
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao carregar métricas (${response.status}).`))
  }
  return (await response.json()) as AdminMetrics
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const response = await adminFetch('/admin/users')
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao carregar usuários (${response.status}).`))
  }
  return (await response.json()) as AdminUser[]
}

export async function fetchAdminUserDetail(userId: string): Promise<AdminUserDetail> {
  const response = await adminFetch(`/admin/users/${userId}`)
  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(response, `Erro ao carregar detalhes do usuário (${response.status}).`),
    )
  }
  return (await response.json()) as AdminUserDetail
}

export async function deleteAdminUser(userId: string): Promise<void> {
  const response = await adminFetch(`/admin/users/${userId}`, { method: 'DELETE' })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao excluir usuário (${response.status}).`))
  }
}

type EditableTable = 'clients' | 'trips' | 'expenses'

export async function updateAdminRecord(
  table: EditableTable,
  id: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const response = await adminFetch(`/admin/${table}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao salvar alteração (${response.status}).`))
  }
}

export async function deleteAdminRecord(table: EditableTable, id: string): Promise<void> {
  const response = await adminFetch(`/admin/${table}/${id}`, { method: 'DELETE' })
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Erro ao excluir registro (${response.status}).`))
  }
}
