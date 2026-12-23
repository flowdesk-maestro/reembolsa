/**
 * Criptografa/decifra a chave de IA de cada usuário (AES-GCM) antes de
 * gravá-la em `ai_credentials`, usando o segredo SETTINGS_ENCRYPTION_KEY do
 * Worker — nunca exposto ao frontend nem gravado em texto puro no banco
 * (docs/02-ARQUITETURA.md §4: "Segredos e chaves de API somente no
 * backend"). O IV vai junto com o texto cifrado, separado por ".".
 */

async function importKey(base64Key: string): Promise<CryptoKey> {
  const raw = Uint8Array.from(atob(base64Key), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

function toBase64(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

export async function encryptSecret(encryptionKeyBase64: string, plaintext: string): Promise<string> {
  const key = await importKey(encryptionKeyBase64)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  )
  return `${toBase64(iv.buffer)}.${toBase64(ciphertext)}`
}

export async function decryptSecret(encryptionKeyBase64: string, stored: string): Promise<string> {
  const [ivPart, ciphertextPart] = stored.split('.')
  if (!ivPart || !ciphertextPart) {
    throw new Error('Formato inválido de credencial cifrada.')
  }
  const key = await importKey(encryptionKeyBase64)
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(ivPart) },
    key,
    fromBase64(ciphertextPart),
  )
  return new TextDecoder().decode(plaintext)
}

export function previewOf(apiKey: string): string {
  const trimmed = apiKey.trim()
  return trimmed.length <= 4 ? trimmed : trimmed.slice(-4)
}
