import { query, queryOne, execute } from '../database'
import { addFinancialRecord } from './financeService'
import dayjs from 'dayjs'

function generateReturnNo(): string {
  const dateStr = dayjs().format('YYYYMMDD')
  const random = Math.floor(10000 + Math.random() * 90000)
  return `RT${dateStr}${random}`
}

export function createReturnOrder(order: any) {
  const returnNo = generateReturnNo()
  
  const result = execute(
    `INSERT INTO return_orders (
      return_no, original_waybill_no,
      sender_name, sender_phone, sender_address,
      recipient_name, recipient_phone, recipient_address,
      express_company, size_type, weight, status, note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      returnNo,
      order.original_waybill_no || '',
      order.sender_name,
      order.sender_phone,
      order.sender_address,
      order.recipient_name || '',
      order.recipient_phone || '',
      order.recipient_address || '',
      order.express_company || '',
      order.size_type || 'medium',
      order.weight || 0,
      'pending',
      order.note || ''
    ]
  )
  
  return {
    success: true,
    id: result.lastInsertRowid,
    return_no: returnNo
  }
}

export function getReturnList(params: any = {}) {
  const { 
    page = 1, pageSize = 20, status, expressCompany, 
    keyword, startDate, endDate 
  } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (status) {
    whereSql += ' AND r.status = ?'
    queryParams.push(status)
  }
  if (expressCompany) {
    whereSql += ' AND r.express_company = ?'
    queryParams.push(expressCompany)
  }
  if (keyword) {
    whereSql += ' AND (r.return_no LIKE ? OR r.sender_name LIKE ? OR r.sender_phone LIKE ? OR r.original_waybill_no LIKE ?)'
    queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  if (startDate) {
    whereSql += ' AND r.created_at >= ?'
    queryParams.push(startDate)
  }
  if (endDate) {
    whereSql += ' AND r.created_at <= ?'
    queryParams.push(endDate + ' 23:59:59')
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM return_orders r ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT r.*, u.real_name as courier_name
     FROM return_orders r
     LEFT JOIN users u ON r.courier_id = u.id
     ${whereSql}
     ORDER BY r.id DESC
     LIMIT ? OFFSET ?`,
    [...queryParams, pageSize, offset]
  )
  
  return {
    list,
    total: totalResult?.count || 0,
    page,
    pageSize
  }
}

export function assignCourier(id: number, courierId: number, timeWindow: string) {
  execute(
    `UPDATE return_orders 
     SET courier_id = ?, pickup_time_window = ?, status = 'assigned',
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [courierId, timeWindow, id]
  )
  
  return { success: true, message: '已分配快递员' }
}

export function updateReturnStatus(id: number, status: string) {
  const order = queryOne('SELECT * FROM return_orders WHERE id = ?', [id]) as any
  if (!order) {
    return { success: false, message: '退单不存在' }
  }
  
  const updates: string[] = ['status = ?', 'updated_at = CURRENT_TIMESTAMP']
  const params: any[] = [status]
  
  if (status === 'picked_up') {
    updates.push('actual_pickup_time = CURRENT_TIMESTAMP')
  }
  
  if (status === 'completed') {
    const returnFee = 8
    updates.push('return_fee = ?')
    params.push(returnFee)
    
    addFinancialRecord({
      record_type: 'return_fee',
      express_company: order.express_company || '未知',
      amount: returnFee,
      fee_type: '退件费',
      description: `退单${order.return_no}退件费`,
      return_id: id
    })
  }
  
  params.push(id)
  
  execute(`UPDATE return_orders SET ${updates.join(', ')} WHERE id = ?`, params)
  
  return { success: true }
}

export function getReturnDetail(id: number) {
  const order = queryOne(
    `SELECT r.*, u.real_name as courier_name, u.phone as courier_phone
     FROM return_orders r
     LEFT JOIN users u ON r.courier_id = u.id
     WHERE r.id = ?`,
    [id]
  )
  return order
}
