import {
  deleteRecord,
  deleteUser,
  getMetrics,
  getUserDetail,
  isAdminEmail,
  listUsers,
  updateRecord,
} from './admin'
import { getBearerToken } from './auth'
import { errorResponse, jsonResponse } from './cors'
import type { Env } from './env'
import { AuthTokenError, verifyUser } from './neonAuth'

const EDITABLE_TABLES = ['clients', 'trips', 'expenses'] as const
type EditableTable = (typeof EDITABLE_TABLES)[number]

function isEditableTable(value: string): value is EditableTable {
  return (EDITABLE_TABLES as readonly string[]).includes(value)
}

async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  const token = getBearerToken(request)
  if (!token) return errorResponse(env, 'Autenticação necessária.', 401)
  try {
    const user = await verifyUser(env, token)
    if (!isAdminEmail(env, user.email)) {
      return errorResponse(env, 'Acesso restrito ao administrador.', 403)
    }
  } catch (error) {
    if (error instanceof AuthTokenError) {
      return errorResponse(env, 'Token inválido ou expirado.', 401)
    }
    throw error
  }
  return null
}

export async function handleAdminMetrics(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  return jsonResponse(env, await getMetrics(env))
}

export async function handleAdminListUsers(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  return jsonResponse(env, await listUsers(env))
}

export async function handleAdminUserDetail(
  request: Request,
  env: Env,
  userId: string,
): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  return jsonResponse(env, await getUserDetail(env, userId))
}

export async function handleAdminDeleteUser(
  request: Request,
  env: Env,
  userId: string,
): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  await deleteUser(env, userId)
  return jsonResponse(env, { ok: true })
}

export async function handleAdminUpdateRecord(
  request: Request,
  env: Env,
  table: string,
  id: string,
): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  if (!isEditableTable(table)) return errorResponse(env, 'Recurso inválido.', 404)

  let patch: Record<string, unknown>
  try {
    patch = (await request.json()) as Record<string, unknown>
  } catch {
    return errorResponse(env, 'Corpo inválido: envie JSON.', 400)
  }

  try {
    await updateRecord(env, table, id, patch)
  } catch (error) {
    console.error('Erro ao atualizar registro admin:', error)
    return errorResponse(env, 'Não foi possível atualizar o registro.', 502)
  }
  return jsonResponse(env, { ok: true })
}

export async function handleAdminDeleteRecord(
  request: Request,
  env: Env,
  table: string,
  id: string,
): Promise<Response> {
  const denied = await requireAdmin(request, env)
  if (denied) return denied
  if (!isEditableTable(table)) return errorResponse(env, 'Recurso inválido.', 404)

  try {
    await deleteRecord(env, table, id)
  } catch (error) {
    console.error('Erro ao excluir registro admin:', error)
    return errorResponse(
      env,
      'Não foi possível excluir o registro (ele pode ter viagens ou despesas vinculadas).',
      409,
    )
  }
  return jsonResponse(env, { ok: true })
}
