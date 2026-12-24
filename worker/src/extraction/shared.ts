export const SUPPORTED_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

export const EXTRACTION_PROMPT = `Você recebe a foto ou digitalização de um comprovante de despesa de viagem (nota fiscal, cupom fiscal ou recibo). Leia o documento e devolva apenas um objeto JSON, sem nenhum texto antes ou depois e sem bloco de código, com exatamente estes campos:

{
  "merchant_name": string ou null (nome do estabelecimento),
  "document_date": string "AAAA-MM-DD" ou null (data da compra/emissão),
  "total_amount": número ou null (valor total pago, sem símbolo de moeda),
  "currency": string de 3 letras ou null (ex. "BRL"),
  "description": string curta ou null (o que foi comprado/contratado),
  "suggested_category": uma destas strings, ou null se não tiver certeza — "alimentacao", "hospedagem", "combustivel", "pedagios", "estacionamento", "transporte", "outros",
  "confidence": número entre 0 e 1 (sua confiança geral nesta extração),
  "warnings": array de strings (avisos sobre campos que não conseguiu ler com segurança; pode ser vazio)
}

Nunca invente um valor que não está legível no documento: nesse caso, use null e registre um aviso em "warnings". Responda somente com o JSON, nada mais.`

/**
 * Quando um OCR real (ver OCR_PROVIDER) já leu o comprovante, inclui esse
 * texto como contexto adicional antes do prompt de extração — o OCR tende a
 * acertar números e datas com mais precisão que a leitura visual da IA, mas
 * pode errar palavras isoladas, então a imagem continua sendo enviada junto
 * para a IA conferir. Com OCR_PROVIDER vazio (adaptador mock), `ocrText` vem
 * vazio e o prompt fica igual ao de antes (só a imagem).
 */
export function buildExtractionPrompt(ocrText: string): string {
  const trimmed = ocrText.trim()
  if (!trimmed) {
    return EXTRACTION_PROMPT
  }
  return `Texto já extraído do comprovante por um OCR (pode ter pequenos erros de leitura — confira e corrija usando a imagem quando necessário):
"""
${trimmed}
"""

${EXTRACTION_PROMPT}`
}

export function arrayBufferToBase64(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < view.length; i += chunkSize) {
    binary += String.fromCharCode(...view.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export function parseJsonFromText(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = (fenced ? fenced[1] : trimmed).trim()
  try {
    return JSON.parse(candidate)
  } catch {
    return null
  }
}
