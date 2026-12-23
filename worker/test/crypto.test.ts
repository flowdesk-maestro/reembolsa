import { describe, expect, it } from 'vitest'
import { decryptSecret, encryptSecret, previewOf } from '../src/settings/crypto'

function randomKeyBase64(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...bytes))
}

const KEY_A = randomKeyBase64()
const KEY_B = randomKeyBase64()

describe('encryptSecret / decryptSecret', () => {
  it('decifra exatamente o que foi cifrado', async () => {
    const stored = await encryptSecret(KEY_A, 'sk-ant-minha-chave-secreta')
    const plaintext = await decryptSecret(KEY_A, stored)
    expect(plaintext).toBe('sk-ant-minha-chave-secreta')
  })

  it('nunca grava a chave em texto puro', async () => {
    const stored = await encryptSecret(KEY_A, 'sk-ant-minha-chave-secreta')
    expect(stored).not.toContain('sk-ant-minha-chave-secreta')
  })

  it('produz um IV diferente a cada chamada (saída não determinística)', async () => {
    const a = await encryptSecret(KEY_A, 'mesmo-valor')
    const b = await encryptSecret(KEY_A, 'mesmo-valor')
    expect(a).not.toBe(b)
  })

  it('falha ao decifrar com a chave de criptografia errada', async () => {
    const stored = await encryptSecret(KEY_A, 'sk-ant-minha-chave-secreta')
    await expect(decryptSecret(KEY_B, stored)).rejects.toThrow()
  })
})

describe('previewOf', () => {
  it('devolve os últimos 4 caracteres', () => {
    expect(previewOf('sk-ant-abcdef1234')).toBe('1234')
  })

  it('devolve o valor inteiro quando tem 4 caracteres ou menos', () => {
    expect(previewOf('ab')).toBe('ab')
  })
})
