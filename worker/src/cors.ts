import type { Env } from './env'

export function corsHeaders(env: Env): HeadersInit {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    Vary: 'Origin',
  }
}

export function handlePreflight(env: Env): Response {
  return new Response(null, { status: 204, headers: corsHeaders(env) })
}

export function jsonResponse(env: Env, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(env), 'Content-Type': 'application/json' },
  })
}

export function errorResponse(env: Env, message: string, status: number): Response {
  return jsonResponse(env, { error: message }, status)
}
