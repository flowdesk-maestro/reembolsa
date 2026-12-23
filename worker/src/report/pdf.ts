import { PDFDocument, PDFFont, StandardFonts, rgb } from 'pdf-lib'
import type { ReportData } from './types'

const PAGE_WIDTH = 841.89 // A4 paisagem
const PAGE_HEIGHT = 595.28
const MARGIN = 36
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

// Cores da identidade visual: Verde Petróleo, Verde Principal.
const BRAND_DARK = rgb(0x12 / 255, 0x3b / 255, 0x35 / 255)
const BRAND_MAIN = rgb(0x16 / 255, 0xa0 / 255, 0x78 / 255)
const INK = rgb(0x12 / 255, 0x12 / 255, 0x12 / 255)
const MUTED = rgb(0.4, 0.4, 0.4)
const WHITE = rgb(1, 1, 1)
const GRID = rgb(0, 0, 0)
const HEADER_FILL = rgb(0.9, 0.9, 0.9)
const TOTALS_FILL = rgb(0.95, 0.95, 0.95)

type Column = { key: string; label: string; width: number }

// Mapeia as categorias de despesa do app para as colunas fixas do modelo de
// prestação de contas (despesas do dia a dia da viagem).
const CATEGORY_COLUMN: Record<string, 'combustivel' | 'alimentacao' | 'hotel' | 'passagem' | 'outras'> = {
  combustivel: 'combustivel',
  alimentacao: 'alimentacao',
  hospedagem: 'hotel',
  transporte: 'passagem',
  pedagios: 'outras',
  estacionamento: 'outras',
  outros: 'outras',
}

// Categorias que entram na seção "Despesas Diversas" (gastos avulsos, não
// ligados ao dia a dia da viagem).
const DESPESAS_DIVERSAS_COLUMNS = [
  { key: 'diarista', label: 'DIARISTA' },
  { key: 'material_escritorio', label: 'MAT. COZINHA/LIMP/ESCRITÓRIO' },
  { key: 'correios', label: 'CORREIOS' },
  { key: 'manutencao_veiculo', label: 'MANUTENÇÃO VEÍCULO' },
  { key: 'manutencao_imovel', label: 'MANUT. IMÓVEL' },
] as const

const DESPESAS_DIVERSAS_KEYS: string[] = DESPESAS_DIVERSAS_COLUMNS.map((c) => c.key)

const COLUMNS: Column[] = [
  { key: 'date', label: 'Data', width: 48 },
  { key: 'origem', label: 'Origem', width: 60 },
  { key: 'destino', label: 'Destino', width: 70 },
  { key: 'combustivel', label: 'Combustível', width: 60 },
  { key: 'alimentacao', label: 'Alimentação', width: 62 },
  { key: 'hotel', label: 'Hotel', width: 46 },
  { key: 'passagem', label: 'Passagem', width: 56 },
  { key: 'outras', label: 'Outras', width: 46 },
]
const FINALIDADE_WIDTH = CONTENT_WIDTH - COLUMNS.reduce((sum, c) => sum + c.width, 0)

const numberFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function formatNumber(value: number): string {
  return value === 0 ? '' : numberFormatter.format(value)
}

function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

function wrapText(font: PDFFont, text: string, maxWidth: number, size: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (current && font.widthOfTextAtSize(candidate, size) > maxWidth) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines
}

type DayRow = {
  date: string
  combustivel: number
  alimentacao: number
  hotel: number
  passagem: number
  outras: number
}

function groupExpensesByDay(expenses: ReportData['expenses']): DayRow[] {
  const byDate = new Map<string, DayRow>()
  for (const expense of expenses) {
    let row = byDate.get(expense.expense_date)
    if (!row) {
      row = {
        date: expense.expense_date,
        combustivel: 0,
        alimentacao: 0,
        hotel: 0,
        passagem: 0,
        outras: 0,
      }
      byDate.set(expense.expense_date, row)
    }
    const column = CATEGORY_COLUMN[expense.category] ?? 'outras'
    row[column] += expense.amount
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Gera o PDF da prestação de contas no formato de planilha (grade com bordas,
 * um dia por linha, categorias fixas em coluna) alinhado ao modelo usado pelo
 * escritório para "Relatório de Viagens e Despesas em Geral", incluindo
 * controle de quilometragem e despesas gerais fora da viagem (diarista,
 * material de escritório, correios, manutenção de veículo/imóvel).
 */
export async function generateReportPdf(data: ReportData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold)
  const italicBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique)

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  let y = PAGE_HEIGHT - MARGIN

  function ensureSpace(height: number) {
    if (y - height < MARGIN) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
      y = PAGE_HEIGHT - MARGIN
    }
  }

  type Cell = { text: string; width: number; bold?: boolean; fill?: ReturnType<typeof rgb>; color?: ReturnType<typeof rgb>; align?: 'left' | 'right' | 'center' }

  function drawGridRow(cells: Cell[], height: number, size = 9) {
    ensureSpace(height)
    let x = MARGIN
    for (const cell of cells) {
      page.drawRectangle({
        x,
        y: y - height,
        width: cell.width,
        height,
        color: cell.fill,
        borderColor: GRID,
        borderWidth: 0.6,
      })
      const textFont = cell.bold ? boldFont : font
      const textWidth = textFont.widthOfTextAtSize(cell.text, size)
      let textX = x + 4
      if (cell.align === 'right') textX = x + cell.width - 4 - textWidth
      if (cell.align === 'center') textX = x + (cell.width - textWidth) / 2
      page.drawText(cell.text, {
        x: textX,
        y: y - height / 2 - size / 2.8,
        size,
        font: textFont,
        color: cell.color ?? INK,
      })
      x += cell.width
    }
    y -= height
  }

  // Faixa de título
  ensureSpace(26)
  page.drawRectangle({ x: MARGIN, y: y - 24, width: CONTENT_WIDTH, height: 24, color: BRAND_DARK, borderColor: GRID, borderWidth: 0.6 })
  const title = 'RELATÓRIO DE VIAGENS E DESPESAS EM GERAL'
  const titleWidth = italicBoldFont.widthOfTextAtSize(title, 13)
  page.drawText(title, {
    x: MARGIN + (CONTENT_WIDTH - titleWidth) / 2,
    y: y - 17,
    size: 13,
    font: italicBoldFont,
    color: WHITE,
  })
  y -= 24

  const professionalName = data.professional.full_name ?? data.professional.email

  // EMPRESA / RESPONSÁVEL
  const empresaLabelW = 70
  const respLabelW = 80
  const empresaValueW = 330
  const respValueW = CONTENT_WIDTH - empresaLabelW - respLabelW - empresaValueW
  drawGridRow(
    [
      { text: 'EMPRESA:', width: empresaLabelW, bold: true, fill: HEADER_FILL },
      { text: data.client.name, width: empresaValueW, bold: true, color: BRAND_DARK },
      { text: 'RESPONSÁVEL:', width: respLabelW, bold: true, fill: HEADER_FILL },
      { text: professionalName, width: respValueW, bold: true, color: BRAND_DARK },
    ],
    18,
  )

  // KM inicial / final / total
  const km = data.trip
  const totalKm = km.km_inicial != null && km.km_final != null ? km.km_final - km.km_inicial : null
  const kmLabelW = 72
  const kmValueW = 64
  const totalKmValueW = 60
  const totalKmLabelW = CONTENT_WIDTH - kmLabelW * 2 - kmValueW * 2 - totalKmValueW
  drawGridRow(
    [
      { text: 'KM INICIAL:', width: kmLabelW, bold: true, fill: HEADER_FILL },
      { text: km.km_inicial != null ? String(km.km_inicial) : '', width: kmValueW, bold: true, align: 'center' },
      { text: 'KM FINAL:', width: kmLabelW, bold: true, fill: HEADER_FILL },
      { text: km.km_final != null ? String(km.km_final) : '', width: kmValueW, bold: true, align: 'center' },
      { text: totalKm != null ? String(totalKm) : '', width: totalKmValueW, bold: true, align: 'center' },
      { text: 'TOTAL DA QUILOMETRAGEM', width: totalKmLabelW, bold: true, fill: HEADER_FILL },
    ],
    16,
  )

  // Cabeçalho da tabela de despesas
  drawGridRow(
    [
      ...COLUMNS.map((c) => ({ text: c.label.toUpperCase(), width: c.width, bold: true, fill: HEADER_FILL, align: 'center' as const })),
      { text: 'FINALIDADE DA VIAGEM', width: FINALIDADE_WIDTH, bold: true, fill: HEADER_FILL, align: 'center' as const },
    ],
    16,
    8,
  )

  const tripExpenses = data.expenses.filter((e) => !DESPESAS_DIVERSAS_KEYS.includes(e.category))
  const diversasExpenses = data.expenses.filter((e) => DESPESAS_DIVERSAS_KEYS.includes(e.category))

  const rows = groupExpensesByDay(tripExpenses)
  const totals = { combustivel: 0, alimentacao: 0, hotel: 0, passagem: 0, outras: 0 }
  const rowSize = 8.5
  const lineHeight = 10

  if (rows.length === 0) {
    drawGridRow(
      [
        ...COLUMNS.map((c) => ({ text: '', width: c.width })),
        { text: 'Nenhuma despesa registrada nesta viagem.', width: FINALIDADE_WIDTH, color: MUTED },
      ],
      16,
      rowSize,
    )
  }

  for (const row of rows) {
    const finalidadeLines = wrapText(font, data.trip.purpose, FINALIDADE_WIDTH - 8, rowSize)
    const rowHeight = Math.max(finalidadeLines.length * lineHeight + 6, 16)
    ensureSpace(rowHeight)

    let x = MARGIN
    const cells: Cell[] = [
      { text: formatDate(row.date), width: COLUMNS[0].width, align: 'center' },
      {
        text:
          data.trip.origin_city && data.trip.origin_state
            ? `${data.trip.origin_city}/${data.trip.origin_state}`
            : '—',
        width: COLUMNS[1].width,
        align: 'center',
      },
      {
        text: `${data.trip.destination_city}/${data.trip.destination_state}`,
        width: COLUMNS[2].width,
        align: 'center',
      },
      { text: formatNumber(row.combustivel), width: COLUMNS[3].width, align: 'right' },
      { text: formatNumber(row.alimentacao), width: COLUMNS[4].width, align: 'right' },
      { text: formatNumber(row.hotel), width: COLUMNS[5].width, align: 'right' },
      { text: formatNumber(row.passagem), width: COLUMNS[6].width, align: 'right' },
      { text: formatNumber(row.outras), width: COLUMNS[7].width, align: 'right' },
    ]
    for (const cell of cells) {
      page.drawRectangle({ x, y: y - rowHeight, width: cell.width, height: rowHeight, borderColor: GRID, borderWidth: 0.6 })
      const w = font.widthOfTextAtSize(cell.text, rowSize)
      let textX = x + 4
      if (cell.align === 'right') textX = x + cell.width - 4 - w
      if (cell.align === 'center') textX = x + (cell.width - w) / 2
      page.drawText(cell.text, { x: textX, y: y - rowHeight / 2 - rowSize / 2.8, size: rowSize, font, color: INK })
      x += cell.width
    }
    page.drawRectangle({ x, y: y - rowHeight, width: FINALIDADE_WIDTH, height: rowHeight, borderColor: GRID, borderWidth: 0.6 })
    finalidadeLines.forEach((line, index) => {
      page.drawText(line, {
        x: x + 4,
        y: y - 11 - index * lineHeight,
        size: rowSize,
        font,
        color: INK,
      })
    })

    totals.combustivel += row.combustivel
    totals.alimentacao += row.alimentacao
    totals.hotel += row.hotel
    totals.passagem += row.passagem
    totals.outras += row.outras

    y -= rowHeight
  }

  // Linha de totais por coluna
  drawGridRow(
    [
      { text: '', width: COLUMNS[0].width, fill: TOTALS_FILL },
      { text: '', width: COLUMNS[1].width, fill: TOTALS_FILL },
      { text: 'TOTAL', width: COLUMNS[2].width, bold: true, fill: TOTALS_FILL, align: 'center' },
      { text: formatNumber(totals.combustivel), width: COLUMNS[3].width, bold: true, fill: TOTALS_FILL, align: 'right' },
      { text: formatNumber(totals.alimentacao), width: COLUMNS[4].width, bold: true, fill: TOTALS_FILL, align: 'right' },
      { text: formatNumber(totals.hotel), width: COLUMNS[5].width, bold: true, fill: TOTALS_FILL, align: 'right' },
      { text: formatNumber(totals.passagem), width: COLUMNS[6].width, bold: true, fill: TOTALS_FILL, align: 'right' },
      { text: formatNumber(totals.outras), width: COLUMNS[7].width, bold: true, fill: TOTALS_FILL, align: 'right' },
      { text: '', width: FINALIDADE_WIDTH, fill: TOTALS_FILL },
    ],
    16,
  )

  const tableTotal = totals.combustivel + totals.alimentacao + totals.hotel + totals.passagem + totals.outras

  // Despesas diversas
  drawGridRow([{ text: 'DESPESAS DIVERSAS', width: CONTENT_WIDTH, bold: true, fill: HEADER_FILL, align: 'center' }], 16)

  const diversasTotals = new Map<string, number>()
  for (const expense of diversasExpenses) {
    diversasTotals.set(expense.category, (diversasTotals.get(expense.category) ?? 0) + expense.amount)
  }
  const diversasColWidth = CONTENT_WIDTH / DESPESAS_DIVERSAS_COLUMNS.length
  drawGridRow(
    DESPESAS_DIVERSAS_COLUMNS.map((c) => ({
      text: c.label,
      width: diversasColWidth,
      bold: true,
      fill: HEADER_FILL,
      align: 'center' as const,
    })),
    22,
    7.5,
  )
  const diversasTotal = [...diversasTotals.values()].reduce((sum, value) => sum + value, 0)
  drawGridRow(
    DESPESAS_DIVERSAS_COLUMNS.map((c) => ({
      text: formatNumber(diversasTotals.get(c.key) ?? 0),
      width: diversasColWidth,
      align: 'center' as const,
    })),
    16,
  )

  // Média diária de alimentação e custo do km rodado (ambos calculados
  // automaticamente a partir das despesas já lançadas, nunca digitados).
  const alimentacaoDays = new Set(rows.filter((r) => r.alimentacao > 0).map((r) => r.date)).size
  const mediaAlimentacao = alimentacaoDays > 0 ? totals.alimentacao / alimentacaoDays : 0
  const grandTotal = tableTotal + diversasTotal
  const custoPorKm = totalKm != null && totalKm > 0 ? grandTotal / totalKm : null

  const metricLabelW = CONTENT_WIDTH * 0.55
  const metricValueW = CONTENT_WIDTH - metricLabelW
  drawGridRow(
    [
      { text: 'MÉDIA DIÁRIA DE ALIMENTAÇÃO', width: metricLabelW, bold: true, fill: HEADER_FILL },
      { text: mediaAlimentacao > 0 ? formatCurrency(mediaAlimentacao) : '', width: metricValueW, align: 'center' },
    ],
    16,
  )
  drawGridRow(
    [
      { text: 'CUSTO DO QUILÔMETRO RODADO', width: metricLabelW, bold: true, fill: HEADER_FILL },
      { text: custoPorKm != null ? `${formatCurrency(custoPorKm)}/km` : '', width: metricValueW, align: 'center' },
    ],
    16,
  )

  ensureSpace(24)
  page.drawRectangle({ x: MARGIN, y: y - 20, width: CONTENT_WIDTH, height: 20, color: BRAND_MAIN, borderColor: GRID, borderWidth: 0.6 })
  page.drawText('VALOR A SER REEMBOLSADO', { x: MARGIN + 8, y: y - 13, size: 11, font: boldFont, color: WHITE })
  const grandTotalText = formatCurrency(grandTotal)
  page.drawText(grandTotalText, {
    x: MARGIN + CONTENT_WIDTH - 8 - boldFont.widthOfTextAtSize(grandTotalText, 12),
    y: y - 13,
    size: 12,
    font: boldFont,
    color: WHITE,
  })
  y -= 60

  // Assinaturas
  ensureSpace(40)
  const sigWidth = CONTENT_WIDTH / 3 - 10
  const signatures: [string, string][] = [
    [professionalName, 'Profissional'],
    ['', 'Departamento financeiro'],
    [data.client.name, 'Cliente'],
  ]
  signatures.forEach(([name, label], index) => {
    const x = MARGIN + index * (sigWidth + 15)
    page.drawLine({ start: { x, y }, end: { x: x + sigWidth, y }, thickness: 0.75, color: MUTED })
    page.drawText(name, { x, y: y - 12, size: 9, font, color: INK })
    page.drawText(label, { x, y: y - 24, size: 8, font, color: MUTED })
  })

  // Comprovantes em anexo: uma página por comprovante, na ordem das despesas,
  // para que a prestação de contas já saia acompanhada das evidências.
  const expensesWithReceipts = data.expenses.filter((expense) => expense.receipts.length > 0)
  if (expensesWithReceipts.length > 0) {
    const anexoPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    const anexoTitle = 'COMPROVANTES EM ANEXO'
    const anexoTitleWidth = boldFont.widthOfTextAtSize(anexoTitle, 16)
    anexoPage.drawText(anexoTitle, {
      x: (PAGE_WIDTH - anexoTitleWidth) / 2,
      y: PAGE_HEIGHT / 2,
      size: 16,
      font: boldFont,
      color: BRAND_DARK,
    })

    for (const expense of expensesWithReceipts) {
      for (const receipt of expense.receipts) {
        const caption = `${formatDate(expense.expense_date)} — ${expense.establishment} — ${formatCurrency(expense.amount)}`
        const receiptPage = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
        receiptPage.drawText(caption, {
          x: MARGIN,
          y: PAGE_HEIGHT - MARGIN - 4,
          size: 11,
          font: boldFont,
          color: INK,
        })

        const imageAreaTop = PAGE_HEIGHT - MARGIN - 24
        const imageAreaHeight = imageAreaTop - MARGIN

        let image
        try {
          if (receipt.contentType === 'image/jpeg') {
            image = await pdfDoc.embedJpg(receipt.bytes)
          } else if (receipt.contentType === 'image/png') {
            image = await pdfDoc.embedPng(receipt.bytes)
          }
        } catch (error) {
          console.error('Falha ao incorporar comprovante no PDF:', error)
        }

        if (image) {
          const scale = Math.min(CONTENT_WIDTH / image.width, imageAreaHeight / image.height, 1)
          const drawWidth = image.width * scale
          const drawHeight = image.height * scale
          receiptPage.drawImage(image, {
            x: MARGIN + (CONTENT_WIDTH - drawWidth) / 2,
            y: MARGIN + (imageAreaHeight - drawHeight) / 2,
            width: drawWidth,
            height: drawHeight,
          })
        } else {
          receiptPage.drawText('Não foi possível exibir este comprovante aqui; ele continua disponível no app.', {
            x: MARGIN,
            y: imageAreaTop - 20,
            size: 10,
            font,
            color: MUTED,
          })
        }
      }
    }
  }

  return pdfDoc.save()
}
