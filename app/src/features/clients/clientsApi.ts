import { neon } from '../../lib/neonClient'
import type { Client, ClientInput } from './types'

export async function listClients(): Promise<Client[]> {
  const { data, error } = await neon
    .from('clients')
    .select('id, name, email, created_at, updated_at')
    .order('name', { ascending: true })

  if (error) throw error
  return data
}

export async function createClient(input: ClientInput): Promise<Client> {
  const { data: sessionData, error: sessionError } = await neon.auth.getSession()
  if (sessionError) throw sessionError
  if (!sessionData?.user) throw new Error('Usuário não autenticado.')

  const { data, error } = await neon
    .from('clients')
    .insert({ ...input, user_id: sessionData.user.id })
    .select('id, name, email, created_at, updated_at')
    .single()

  if (error) throw error
  return data
}

export async function updateClient(id: string, input: ClientInput): Promise<Client> {
  const { data, error } = await neon
    .from('clients')
    .update(input)
    .eq('id', id)
    .select('id, name, email, created_at, updated_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteClient(id: string): Promise<void> {
  const { error } = await neon.from('clients').delete().eq('id', id)
  if (error) {
    if (error.code === '23001' || error.code === '23503') {
      throw new Error(
        'Não é possível excluir: este cliente tem viagens cadastradas. Exclua as viagens primeiro.',
      )
    }
    throw error
  }
}
