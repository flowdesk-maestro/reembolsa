export type AdminMetrics = {
  users: number
  clients: number
  trips_open: number
  trips_closed: number
  expenses_count: number
  expenses_total: number
  receipts_active: number
  reports_sent: number
  reports_failed: number
}

export type AdminUser = {
  id: string
  email: string
  name: string
  full_name: string | null
  created_at: string
  clients_count: number
  trips_count: number
  expenses_count: number
}

export type AdminClient = { id: string; name: string; email: string }

export type AdminTrip = {
  id: string
  client_id: string
  purpose: string
  origin_city: string | null
  origin_state: string | null
  destination_city: string
  destination_state: string
  start_date: string
  end_date: string | null
  status: 'open' | 'closed'
}

export type AdminExpense = {
  id: string
  trip_id: string
  establishment: string
  expense_date: string
  amount: number
  currency: string
  category: string
}

export type AdminUserDetail = {
  clients: AdminClient[]
  trips: AdminTrip[]
  expenses: AdminExpense[]
}
