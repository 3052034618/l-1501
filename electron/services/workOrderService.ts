import { query, queryOne, execute } from '../database'
import dayjs from 'dayjs'

function generateOrderNo(): string {
  const dateStr = dayjs().format('YYYYMMDD')
  const random = Math.floor(10000 + Math.random() * 90000)
  return `WO${dateStr}${random}`
}

export function getWorkOrderList(params: any = {}) {
  const { 
    page = 1, pageSize = 20, status, orderType, 
    keyword, startDate, endDate 
  } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (status) {
    whereSql += ' AND w.status = ?'
    queryParams.push(status)
  }
  if (orderType) {
    whereSql += ' AND w.order_type = ?'
    queryParams.push(orderType)
  }
  if (keyword) {
    whereSql += ' AND (w.order_no LIKE ? OR w.title LIKE ?)'
    queryParams.push(`%${keyword}%`, `%${keyword}%`)
  }
  if (startDate) {
    whereSql += ' AND w.created_at >= ?'
    queryParams.push(startDate)
  }
  if (endDate) {
    whereSql += ' AND w.created_at <= ?'
    queryParams.push(endDate + ' 23:59:59')
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM work_orders w ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT w.*, 
            u1.real_name as creator_name,
            u2.real_name as handler_name
     FROM work_orders w
     LEFT JOIN users u1 ON w.created_by = u1.id
     LEFT JOIN users u2 ON w.handler_id = u2.id
     ${whereSql}
     ORDER BY w.id DESC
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

export function createWorkOrder(order: any) {
  const orderNo = generateOrderNo()
  
  const result = execute(
    `INSERT INTO work_orders (
      order_no, order_type, related_id, title,
      description, status, created_by
    ) VALUES (?, ?, ?, ?, ?, 'pending', ?)`,
    [
      orderNo,
      order.order_type,
      order.related_id || null,
      order.title,
      order.description || '',
      order.created_by || null
    ]
  )
  
  return {
    success: true,
    id: result.lastInsertRowid,
    order_no: orderNo
  }
}

export function handleWorkOrder(id: number, handlerId: number, result: string) {
  execute(
    `UPDATE work_orders 
     SET status = 'handled', 
         handler_id = ?, 
         handle_result = ?,
         handled_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [handlerId, result, id]
  )
  
  return { success: true, message: '工单已处理' }
}

export function getWorkOrderDetail(id: number) {
  const order = queryOne(
    `SELECT w.*, 
            u1.real_name as creator_name,
            u2.real_name as handler_name
     FROM work_orders w
     LEFT JOIN users u1 ON w.created_by = u1.id
     LEFT JOIN users u2 ON w.handler_id = u2.id
     WHERE w.id = ?`,
    [id]
  )
  return order
}

export function getWorkOrderStats() {
  const stats = query(
    `SELECT status, COUNT(*) as count
     FROM work_orders
     GROUP BY status
     ORDER BY status`
  ) as { status: string, count: number }[]
  
  const result: any = {
    total: 0,
    pending: 0,
    handling: 0,
    handled: 0,
    closed: 0
  }
  
  stats.forEach(item => {
    result.total += item.count
    result[item.status] = item.count
  })
  
  return result
}
