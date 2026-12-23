import { describe, expect, it } from 'vitest'
import { validateImageFile } from '../src/validation'

function makeFile(bytes: number[], type: string, name = 'file'): File {
  return new File([new Uint8Array(bytes)], name, { type })
}

const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]
const PNG_HEADER = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]
const WEBP_HEADER = [
  ...'RIFF'.split('').map((c) => c.charCodeAt(0)),
  0,
  0,
  0,
  0,
  ...'WEBP'.split('').map((c) => c.charCodeAt(0)),
]

describe('validateImageFile', () => {
  it('aceita um JPEG com magic bytes válidos', async () => {
    const result = await validateImageFile(makeFile(JPEG_HEADER, 'image/jpeg'))
    expect(result.ok).toBe(true)
  })

  it('aceita um PNG com magic bytes válidos', async () => {
    const result = await validateImageFile(makeFile(PNG_HEADER, 'image/png'))
    expect(result.ok).toBe(true)
  })

  it('aceita um WebP com magic bytes válidos', async () => {
    const result = await validateImageFile(makeFile(WEBP_HEADER, 'image/webp'))
    expect(result.ok).toBe(true)
  })

  it('rejeita um arquivo vazio', async () => {
    const result = await validateImageFile(makeFile([], 'image/jpeg'))
    expect(result.ok).toBe(false)
  })

  it('rejeita um tipo declarado não suportado', async () => {
    const result = await validateImageFile(makeFile(JPEG_HEADER, 'text/plain'))
    expect(result.ok).toBe(false)
  })

  it('rejeita quando o conteúdo não corresponde ao tipo declarado', async () => {
    const result = await validateImageFile(makeFile([0, 1, 2, 3, 4, 5, 6, 7], 'image/jpeg'))
    expect(result.ok).toBe(false)
  })

  it('rejeita um arquivo maior que o limite de 10 MB', async () => {
    const oversized = new Uint8Array(10 * 1024 * 1024 + 1)
    oversized.set(JPEG_HEADER)
    const file = new File([oversized], 'big.jpg', { type: 'image/jpeg' })
    const result = await validateImageFile(file)
    expect(result.ok).toBe(false)
  })
})
