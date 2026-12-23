export type ExpenseCategory =
  | 'alimentacao'
  | 'hospedagem'
  | 'combustivel'
  | 'pedagios'
  | 'estacionamento'
  | 'transporte'
  | 'outros'
  | 'diarista'
  | 'material_escritorio'
  | 'correios'
  | 'manutencao_veiculo'
  | 'manutencao_imovel'

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  alimentacao: 'Alimentação/refeições',
  hospedagem: 'Hospedagem',
  combustivel: 'Combustível',
  pedagios: 'Pedágios',
  estacionamento: 'Estacionamento',
  transporte: 'Transporte',
  outros: 'Outros',
  diarista: 'Diarista',
  material_escritorio: 'Material de cozinha/limpeza/escritório',
  correios: 'Correios',
  manutencao_veiculo: 'Manutenção de veículo',
  manutencao_imovel: 'Manutenção de imóvel',
}

export const CATEGORY_ORDER: ExpenseCategory[] = [
  'alimentacao',
  'hospedagem',
  'combustivel',
  'pedagios',
  'estacionamento',
  'transporte',
  'outros',
  'diarista',
  'material_escritorio',
  'correios',
  'manutencao_veiculo',
  'manutencao_imovel',
]

/**
 * Categorias que entram na seção "Despesas Diversas" do relatório (gastos
 * avulsos, não ligados ao dia a dia de uma viagem específica).
 */
export const DESPESAS_DIVERSAS_CATEGORIES: ExpenseCategory[] = [
  'diarista',
  'material_escritorio',
  'correios',
  'manutencao_veiculo',
  'manutencao_imovel',
]

export type Expense = {
  id: string
  trip_id: string
  establishment: string
  expense_date: string
  amount: number
  currency: string
  description: string | null
  category: ExpenseCategory
  notes: string | null
  confirmed: boolean
  created_at: string
  updated_at: string
}

export type ExpenseInput = {
  establishment: string
  expense_date: string
  amount: number
  description: string | null
  category: ExpenseCategory
  notes: string | null
}
