const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

const ALLOWED_TYPES: Record<string, { extension: string; magic: (bytes: Uint8Array) => boolean }> = {
  'image/jpeg': {
    extension: 'jpg',
    magic: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  'image/png': {
    extension: 'png',
    magic: (bytes) =>
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a,
  },
  'image/webp': {
    extension: 'webp',
    magic: (bytes) => {
      const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
      const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
      return riff === 'RIFF' && webp === 'WEBP'
    },
  },
}

export type ValidatedFile = {
  bytes: ArrayBuffer
  contentType: string
  extension: string
}

export async function validateImageFile(
  file: File,
): Promise<{ ok: true; file: ValidatedFile } | { ok: false; error: string }> {
  if (file.size === 0) {
    return { ok: false, error: 'Arquivo vazio.' }
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: 'Arquivo maior que o limite permitido (10 MB).' }
  }

  const declaredType = ALLOWED_TYPES[file.type]
  if (!declaredType) {
    return {
      ok: false,
      error: 'Tipo de arquivo não suportado. Envie uma imagem JPEG, PNG ou WebP.',
    }
  }

  const bytes = await file.arrayBuffer()
  const header = new Uint8Array(bytes.slice(0, 12))

  if (!declaredType.magic(header)) {
    return {
      ok: false,
      error: 'O conteúdo do arquivo não corresponde a uma imagem válida.',
    }
  }

  return {
    ok: true,
    file: { bytes, contentType: file.type, extension: declaredType.extension },
  }
}
