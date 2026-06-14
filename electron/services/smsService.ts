import { query, queryOne, execute } from '../database'

export function sendSms(phone: string, content: string, smsType: string = 'notification') {
  execute(
    `INSERT INTO sms_records (phone, content, sms_type, status)
     VALUES (?, ?, ?, ?)`,
    [phone, content, smsType, 'sent']
  )
  
  console.log(`[SMS] 发送到 ${phone}: ${content}`)
  
  return { success: true, message: '短信发送成功' }
}

export function getSmsList(params: any = {}) {
  const { page = 1, pageSize = 20, smsType, phone } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (smsType) {
    whereSql += ' AND sms_type = ?'
    queryParams.push(smsType)
  }
  if (phone) {
    whereSql += ' AND phone LIKE ?'
    queryParams.push(`%${phone}%`)
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM sms_records ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT * FROM sms_records ${whereSql}
     ORDER BY id DESC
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
