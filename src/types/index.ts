export interface User {
  id: number
  username: string
  real_name: string
  role: 'admin' | 'courier' | 'user'
  phone?: string
  status: string
  created_at: string
}

export interface Locker {
  id: number
  locker_no: string
  locker_type: string
  size_type: string
  is_refrigerated: number
  status: string
  location: string
  created_at: string
  updated_at: string
}

export interface Parcel {
  id: number
  waybill_no: string
  express_company: string
  recipient_name: string
  recipient_phone: string
  size_type: string
  is_refrigerated: number
  weight: number
  locker_id: number
  pickup_code: string
  status: string
  inbound_time: string
  outbound_time?: string
  pickup_attempts: number
  is_locked: number
  storage_fee: number
  reminder_count: number
  last_reminder_time?: string
  courier_id?: number
  note?: string
  locker_no?: string
  location?: string
}

export interface ReturnOrder {
  id: number
  return_no: string
  original_waybill_no: string
  sender_name: string
  sender_phone: string
  sender_address: string
  recipient_name: string
  recipient_phone: string
  recipient_address: string
  express_company: string
  size_type: string
  weight: number
  status: string
  courier_id?: number
  pickup_time_window?: string
  actual_pickup_time?: string
  return_fee: number
  note?: string
  created_at: string
  updated_at: string
  courier_name?: string
}

export interface WorkOrder {
  id: number
  order_no: string
  order_type: string
  related_id?: number
  title: string
  description: string
  status: string
  handler_id?: number
  handle_result?: string
  handled_at?: string
  created_by?: number
  created_at: string
  updated_at: string
  creator_name?: string
  handler_name?: string
}

export interface Settlement {
  id: number
  settlement_no: string
  express_company: string
  settlement_month: string
  delivery_fee: number
  storage_fee: number
  return_fee: number
  total_amount: number
  status: string
  created_at: string
  updated_at: string
}

export interface DailyStats {
  stat_date: string
  inbound_count: number
  outbound_count: number
  overdue_count: number
  retention_rate: number
  overdue_rate: number
  storage_fee_total: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
