export type ReportReceipt = {
  bytes: Uint8Array
  contentType: string
}

export type ReportExpense = {
  expense_date: string
  category: string
  establishment: string
  description: string | null
  amount: number
  receipts: ReportReceipt[]
}

export type ReportData = {
  professional: { email: string; full_name: string | null }
  client: { name: string; email: string }
  trip: {
    purpose: string
    origin_city: string | null
    origin_state: string | null
    destination_city: string
    destination_state: string
    start_date: string
    end_date: string | null
    status: 'open' | 'closed'
    km_inicial: number | null
    km_final: number | null
  }
  expenses: ReportExpense[]
}

export type EmailAttachment = {
  filename: string
  contentType: string
  bytes: Uint8Array
}

export interface EmailProvider {
  readonly name: string
  send(input: {
    to: string
    subject: string
    text: string
    attachment: EmailAttachment
  }): Promise<void>
}
