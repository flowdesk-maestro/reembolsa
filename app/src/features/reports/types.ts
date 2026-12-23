export type ReportDeliveryStatus = 'pending' | 'sent' | 'failed'

export type ReportDelivery = {
  id: string
  trip_id: string
  generated_at: string
  sent_at: string | null
  status: ReportDeliveryStatus
  error_message: string | null
}
