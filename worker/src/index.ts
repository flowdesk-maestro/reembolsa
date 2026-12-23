import {
  handleAdminDeleteRecord,
  handleAdminDeleteUser,
  handleAdminListUsers,
  handleAdminMetrics,
  handleAdminUpdateRecord,
  handleAdminUserDetail,
} from './adminHandlers'
import { errorResponse, handlePreflight, jsonResponse } from './cors'
import type { Env } from './env'
import { handleExtractReceipt } from './extract'
import { handleGetReceipt, handleUpload } from './receipts'
import { handleGetReport, handleSendReport } from './report/handlers'
import { runRetentionSweep } from './retention'
import {
  handleDeleteAiCredentials,
  handleGetAiCredentials,
  handleListAiModels,
  handlePutAiCredentials,
} from './settings/aiCredentials'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return handlePreflight(env)
    }

    try {
      const url = new URL(request.url)

      if (request.method === 'POST' && url.pathname === '/receipts') {
        return await handleUpload(request, env)
      }

      const receiptMatch = /^\/receipts\/([^/]+)$/.exec(url.pathname)
      if (request.method === 'GET' && receiptMatch) {
        return await handleGetReceipt(request, env, receiptMatch[1])
      }

      const extractMatch = /^\/receipts\/([^/]+)\/extract$/.exec(url.pathname)
      if (request.method === 'POST' && extractMatch) {
        return await handleExtractReceipt(request, env, extractMatch[1])
      }

      const reportMatch = /^\/trips\/([^/]+)\/report$/.exec(url.pathname)
      if (request.method === 'GET' && reportMatch) {
        return await handleGetReport(request, env, reportMatch[1])
      }

      const sendReportMatch = /^\/trips\/([^/]+)\/send-report$/.exec(url.pathname)
      if (request.method === 'POST' && sendReportMatch) {
        return await handleSendReport(request, env, sendReportMatch[1])
      }

      if (request.method === 'GET' && url.pathname === '/admin/metrics') {
        return await handleAdminMetrics(request, env)
      }

      if (request.method === 'GET' && url.pathname === '/admin/users') {
        return await handleAdminListUsers(request, env)
      }

      const adminUserMatch = /^\/admin\/users\/([^/]+)$/.exec(url.pathname)
      if (request.method === 'GET' && adminUserMatch) {
        return await handleAdminUserDetail(request, env, adminUserMatch[1])
      }
      if (request.method === 'DELETE' && adminUserMatch) {
        return await handleAdminDeleteUser(request, env, adminUserMatch[1])
      }

      const adminRecordMatch = /^\/admin\/(clients|trips|expenses)\/([^/]+)$/.exec(url.pathname)
      if (request.method === 'PATCH' && adminRecordMatch) {
        return await handleAdminUpdateRecord(request, env, adminRecordMatch[1], adminRecordMatch[2])
      }
      if (request.method === 'DELETE' && adminRecordMatch) {
        return await handleAdminDeleteRecord(request, env, adminRecordMatch[1], adminRecordMatch[2])
      }

      if (url.pathname === '/settings/ai-credentials') {
        if (request.method === 'GET') return await handleGetAiCredentials(request, env)
        if (request.method === 'PUT') return await handlePutAiCredentials(request, env)
        if (request.method === 'DELETE') return await handleDeleteAiCredentials(request, env)
      }

      if (request.method === 'POST' && url.pathname === '/settings/ai-models') {
        return await handleListAiModels(request, env)
      }

      if (request.method === 'POST' && url.pathname === '/internal/run-retention') {
        const providedSecret = request.headers.get('X-Internal-Secret')
        if (!env.INTERNAL_CLEANUP_SECRET || providedSecret !== env.INTERNAL_CLEANUP_SECRET) {
          return errorResponse(env, 'Não autorizado.', 401)
        }
        const result = await runRetentionSweep(env)
        return jsonResponse(env, result)
      }

      return errorResponse(env, 'Rota não encontrada.', 404)
    } catch (error) {
      console.error('Erro não tratado:', error)
      return errorResponse(env, 'Erro interno. Tente novamente em instantes.', 500)
    }
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runRetentionSweep(env).then(() => undefined))
  },
}
