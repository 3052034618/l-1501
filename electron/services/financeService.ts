import { query, queryOne, execute } from '../database'
import dayjs from 'dayjs'

export function addFinancialRecord(record: any) {
  execute(
    `INSERT INTO financial_records (
      record_type, express_company, amount, 
      parcel_id, return_id, fee_type, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      record.record_type,
      record.express_company,
      record.amount,
      record.parcel_id || null,
      record.return_id || null,
      record.fee_type || '',
      record.description || ''
    ]
  )
}

export function getFinancialSummary(params: any = {}) {
  const { startDate, endDate, expressCompany } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (startDate) {
    whereSql += ' AND created_at >= ?'
    queryParams.push(startDate)
  }
  if (endDate) {
    whereSql += ' AND created_at <= ?'
    queryParams.push(endDate + ' 23:59:59')
  }
  if (expressCompany) {
    whereSql += ' AND express_company = ?'
    queryParams.push(expressCompany)
  }
  
  const byType = query(
    `SELECT record_type, fee_type, SUM(amount) as total_amount, COUNT(*) as count
     FROM financial_records
     ${whereSql}
     GROUP BY record_type, fee_type
     ORDER BY record_type`,
    queryParams
  )
  
  const byCompany = query(
    `SELECT express_company, 
            SUM(CASE WHEN record_type = 'delivery_fee' THEN amount ELSE 0 END) as delivery_fee,
            SUM(CASE WHEN record_type = 'storage_fee' THEN amount ELSE 0 END) as storage_fee,
            SUM(CASE WHEN record_type = 'return_fee' THEN amount ELSE 0 END) as return_fee,
            SUM(amount) as total_amount,
            COUNT(*) as count
     FROM financial_records
     ${whereSql}
     GROUP BY express_company
     ORDER BY total_amount DESC`,
    queryParams
  )
  
  const total = queryOne(
    `SELECT SUM(amount) as total_amount, COUNT(*) as count
     FROM financial_records
     ${whereSql}`,
    queryParams
  ) as any
  
  return {
    total: total?.total_amount || 0,
    count: total?.count || 0,
    byType,
    byCompany
  }
}

export function getSettlementList(params: any = {}) {
  const { page = 1, pageSize = 20, status, expressCompany, month } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (status) {
    whereSql += ' AND status = ?'
    queryParams.push(status)
  }
  if (expressCompany) {
    whereSql += ' AND express_company = ?'
    queryParams.push(expressCompany)
  }
  if (month) {
    whereSql += ' AND settlement_month = ?'
    queryParams.push(month)
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM settlements ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT * FROM settlements
     ${whereSql}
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

function generateSettlementNo(): string {
  const dateStr = dayjs().format('YYYYMM')
  const random = Math.floor(1000 + Math.random() * 9000)
  return `JS${dateStr}${random}`
}

export function createSettlement(expressCompany: string, month: string) {
  const existing = queryOne(
    'SELECT id FROM settlements WHERE express_company = ? AND settlement_month = ?',
    [expressCompany, month]
  )
  
  if (existing) {
    return { success: false, message: '该快递公司本月结算单已存在' }
  }
  
  const startDate = `${month}-01`
  const endDate = dayjs(month).endOf('month').format('YYYY-MM-DD')
  
  const summary = queryOne(
    `SELECT 
       SUM(CASE WHEN record_type = 'delivery_fee' THEN amount ELSE 0 END) as delivery_fee,
       SUM(CASE WHEN record_type = 'storage_fee' THEN amount ELSE 0 END) as storage_fee,
       SUM(CASE WHEN record_type = 'return_fee' THEN amount ELSE 0 END) as return_fee,
       SUM(amount) as total_amount
     FROM financial_records
     WHERE express_company = ?
       AND created_at >= ?
       AND created_at <= ?`,
    [expressCompany, startDate, endDate + ' 23:59:59']
  ) as any
  
  const settlementNo = generateSettlementNo()
  
  const result = execute(
    `INSERT INTO settlements (
      settlement_no, express_company, settlement_month,
      delivery_fee, storage_fee, return_fee, total_amount, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      settlementNo,
      expressCompany,
      month,
      summary?.delivery_fee || 0,
      summary?.storage_fee || 0,
      summary?.return_fee || 0,
      summary?.total_amount || 0
    ]
  )
  
  return {
    success: true,
    id: result.lastInsertRowid,
    settlement_no: settlementNo
  }
}

export function getExpressCompanyList() {
  const list = query(`
    SELECT DISTINCT express_company 
    FROM parcels 
    WHERE express_company IS NOT NULL AND express_company != ''
    UNION
    SELECT DISTINCT express_company 
    FROM return_orders 
    WHERE express_company IS NOT NULL AND express_company != ''
    ORDER BY express_company
  `) as { express_company: string }[]
  
  return list.map(item => item.express_company)
}
