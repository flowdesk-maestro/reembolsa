import { getBearerToken } from '../auth'
import { corsHeaders, errorResponse, jsonResponse } from '../cors'
import type { Env } from '../env'
import { ProviderNotConfiguredError } from '../errors'
import {
  NeonRequestError,
  insertReportDelivery,
  markReportDeliveryFailed,
  markReportDeliverySent,
} from '../neon'
import { createEmailProvider } from './factory'
import { fetchReportData } from './dataFetcher'
import { generateReportPdf } from './pdf'

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

export async function handleGetReport(request: Request, env: Env, tripId: string): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let data
  try {
    data = await fetchReportData(env, token, tripId)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  if (!data) {
    return errorResponse(env, 'Viagem não encontrada.', 404)
  }

  const pdfBytes = await generateReportPdf(data)
  const filename = `relatorio-${slugify(data.trip.purpose) || 'viagem'}.pdf`

  return new Response(pdfBytes, {
    status: 200,
    headers: {
      ...corsHeaders(env),
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}

export async function handleSendReport(
  request: Request,
  env: Env,
  tripId: string,
): Promise<Response> {
  const token = getBearerToken(request)
  if (!token) {
    return errorResponse(env, 'Autenticação necessária.', 401)
  }

  let data
  try {
    data = await fetchReportData(env, token, tripId)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  if (!data) {
    return errorResponse(env, 'Viagem não encontrada.', 404)
  }

  let delivery
  try {
    delivery = await insertReportDelivery(env, token, tripId)
  } catch (error) {
    if (error instanceof NeonRequestError) {
      return errorResponse(env, error.message, error.status)
    }
    throw error
  }

  const pdfBytes = await generateReportPdf(data)
  const filename = `relatorio-${slugify(data.trip.purpose) || 'viagem'}.pdf`

  try {
    const provider = createEmailProvider(env)
    await provider.send({
      to: data.client.email,
      subject: `Prestação de contas — ${data.trip.purpose}`,
      text: `Olá, ${data.client.name}. Segue em anexo o relatório de despesas da viagem "${data.trip.purpose}" (${data.trip.destination_city}/${data.trip.destination_state}).`,
      attachment: { filename, contentType: 'application/pdf', bytes: pdfBytes },
    })
  } catch (error) {
    const message =
      error instanceof ProviderNotConfiguredError || error instanceof Error
        ? error.message
        : String(error)
    const failed = await markReportDeliveryFailed(env, token, delivery.id, message)
    return jsonResponse(env, failed, 502)
  }

  const sent = await markReportDeliverySent(env, token, delivery.id)
  return jsonResponse(env, sent, 201)
}
