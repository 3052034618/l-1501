import { query, queryOne, execute } from '../database'
import { findAvailableLocker, occupyLocker, releaseLocker } from './lockerService'
import { sendSms } from './smsService'
import { addFinancialRecord } from './financeService'
import dayjs from 'dayjs'

function generatePickupCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function generateUniquePickupCode(): string {
  let code: string
  do {
    code = generatePickupCode()
    const exists = queryOne('SELECT id FROM parcels WHERE pickup_code = ?', [code])
    if (!exists) break
  } while (true)
  return code
}

export function scanInbound(waybillNo: string, parcelInfo: any) {
  const existing = queryOne('SELECT * FROM parcels WHERE waybill_no = ?', [waybillNo])
  if (existing) {
    return { success: false, message: '该运单已入库', parcel: existing }
  }
  
  const locker = findAvailableLocker(parcelInfo.size_type || 'medium', parcelInfo.is_refrigerated || false)
  if (!locker) {
    return { success: false, message: '暂无可用柜格/货架' }
  }
  
  const pickupCode = generateUniquePickupCode()
  
  const result = execute(
    `INSERT INTO parcels (
      waybill_no, express_company, recipient_name, recipient_phone,
      size_type, is_refrigerated, weight, locker_id, pickup_code,
      status, courier_id, note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      waybillNo,
      parcelInfo.express_company,
      parcelInfo.recipient_name,
      parcelInfo.recipient_phone,
      parcelInfo.size_type || 'medium',
      parcelInfo.is_refrigerated ? 1 : 0,
      parcelInfo.weight || 0,
      locker.id,
      pickupCode,
      'in_station',
      parcelInfo.courier_id || null,
      parcelInfo.note || ''
    ]
  )
  
  occupyLocker(locker.id)
  
  const smsContent = `【快件驿站】您的包裹已到达驿站，取件码：${pickupCode}，柜号：${locker.locker_no}，请尽快取件。`
  sendSms(parcelInfo.recipient_phone, smsContent, 'pickup_code')
  
  addFinancialRecord({
    record_type: 'delivery_fee',
    express_company: parcelInfo.express_company,
    amount: 1.5,
    fee_type: '派费',
    description: `运单${waybillNo}派费`,
    parcel_id: result.lastInsertRowid
  })
  
  const parcel = getParcelDetail(result.lastInsertRowid as number)
  
  return {
    success: true,
    message: '入库成功',
    parcel,
    locker,
    pickupCode
  }
}

export function getParcelList(params: any = {}) {
  const { 
    page = 1, pageSize = 20, status, expressCompany, 
    keyword, startDate, endDate 
  } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (status) {
    whereSql += ' AND p.status = ?'
    queryParams.push(status)
  }
  if (expressCompany) {
    whereSql += ' AND p.express_company = ?'
    queryParams.push(expressCompany)
  }
  if (keyword) {
    whereSql += ' AND (p.waybill_no LIKE ? OR p.recipient_name LIKE ? OR p.recipient_phone LIKE ? OR p.pickup_code LIKE ?)'
    queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  if (startDate) {
    whereSql += ' AND p.inbound_time >= ?'
    queryParams.push(startDate)
  }
  if (endDate) {
    whereSql += ' AND p.inbound_time <= ?'
    queryParams.push(endDate + ' 23:59:59')
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM parcels p ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT p.*, l.locker_no, l.location
     FROM parcels p
     LEFT JOIN lockers l ON p.locker_id = l.id
     ${whereSql}
     ORDER BY p.id DESC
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

export function getParcelDetail(id: number) {
  const parcel = queryOne(
    `SELECT p.*, l.locker_no, l.location, l.locker_type, l.size_type as locker_size, l.is_refrigerated as locker_refrigerated
     FROM parcels p
     LEFT JOIN lockers l ON p.locker_id = l.id
     WHERE p.id = ?`,
    [id]
  )
  return parcel
}

export function getParcelByPickupCode(pickupCode: string) {
  const parcel = queryOne(
    `SELECT p.*, l.locker_no, l.location
     FROM parcels p
     LEFT JOIN lockers l ON p.locker_id = l.id
     WHERE p.pickup_code = ?`,
    [pickupCode]
  )
  return parcel
}

export function pickupParcel(pickupCode: string) {
  const parcel = getParcelByPickupCode(pickupCode)
  if (!parcel) {
    return { success: false, message: '取件码错误' }
  }
  
  if (parcel.status !== 'in_station') {
    return { success: false, message: '包裹状态异常，无法取件' }
  }
  
  if (parcel.is_locked) {
    return { success: false, message: '取件已锁定，请联系管理员' }
  }
  
  const newAttempts = parcel.pickup_attempts + 1
  
  const isValid = pickupCode === parcel.pickup_code
  
  if (!isValid) {
    if (newAttempts >= 3) {
      execute(
        `UPDATE parcels 
         SET pickup_attempts = ?, is_locked = 1, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newAttempts, parcel.id]
      )
      
      return { 
        success: false, 
        message: '取件码错误次数过多，已锁定，请联系管理员',
        locked: true 
      }
    } else {
      execute(
        `UPDATE parcels 
         SET pickup_attempts = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newAttempts, parcel.id]
      )
      
      return { 
        success: false, 
        message: `取件码错误，还有${3 - newAttempts}次机会`,
        attempts: newAttempts
      }
    }
  }
  
  const storageFee = calculateStorageFee(parcel.inbound_time)
  
  execute(
    `UPDATE parcels 
     SET status = 'picked_up', 
         outbound_time = CURRENT_TIMESTAMP, 
         pickup_attempts = ?,
         storage_fee = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [newAttempts, storageFee, parcel.id]
  )
  
  if (parcel.locker_id) {
    releaseLocker(parcel.locker_id)
  }
  
  if (storageFee > 0) {
    addFinancialRecord({
      record_type: 'storage_fee',
      express_company: parcel.express_company,
      amount: storageFee,
      fee_type: '保管费',
      description: `运单${parcel.waybill_no}超时保管费`,
      parcel_id: parcel.id
    })
  }
  
  return {
    success: true,
    message: '取件成功',
    parcel: getParcelDetail(parcel.id),
    storageFee
  }
}

function calculateStorageFee(inboundTime: string): number {
  const inbound = dayjs(inboundTime)
  const now = dayjs()
  const hoursDiff = now.diff(inbound, 'hour')
  
  if (hoursDiff <= 48) {
    return 0
  }
  
  const overdueDays = Math.ceil((hoursDiff - 48) / 24)
  return overdueDays * 1
}

export function getOverdueParcels() {
  const list = query(
    `SELECT p.*, l.locker_no, l.location
     FROM parcels p
     LEFT JOIN lockers l ON p.locker_id = l.id
     WHERE p.status = 'in_station'
       AND p.inbound_time < datetime('now', '-48 hours')
     ORDER BY p.inbound_time ASC`
  )
  
  return list
}

export function updateParcelStatus(id: number, status: string) {
  execute(
    `UPDATE parcels 
     SET status = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [status, id]
  )
  
  return { success: true }
}

export function processOverdueParcels() {
  const overdueList = getOverdueParcels() as any[]
  
  const result: any[] = []
  
  for (const parcel of overdueList) {
    const storageFee = calculateStorageFee(parcel.inbound_time)
    
    const newReminderCount = parcel.reminder_count + 1
    const lastReminderTime = parcel.last_reminder_time
    const shouldSendReminder = !lastReminderTime || 
      dayjs().diff(dayjs(lastReminderTime), 'hour') >= 24
    
    if (shouldSendReminder) {
      const smsContent = `【快件驿站】您的包裹（尾号${parcel.waybill_no.slice(-4)}）已滞留超过48小时，取件码：${parcel.pickup_code}，请尽快取件，超时将产生保管费。`
      sendSms(parcel.recipient_phone, smsContent, 'reminder')
      
      execute(
        `UPDATE parcels 
         SET reminder_count = ?, last_reminder_time = CURRENT_TIMESTAMP,
             storage_fee = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newReminderCount, storageFee, parcel.id]
      )
      
      result.push({
        parcelId: parcel.id,
        waybillNo: parcel.waybill_no,
        sent: true
      })
    }
  }
  
  return {
    total: overdueList.length,
    sent: result.length,
    details: result
  }
}
