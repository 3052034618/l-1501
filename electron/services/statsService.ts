import { query, queryOne, execute } from '../database'
import { writeFileSync } from 'fs'
import { app } from 'electron'
import { join } from 'path'
import { jsPDF } from 'jspdf'
import dayjs from 'dayjs'

export function getDailyStats(date: string) {
  const targetDate = date || dayjs().format('YYYY-MM-DD')
  
  const inboundResult = queryOne(
    'SELECT COUNT(*) as count FROM parcels WHERE DATE(inbound_time) = ?',
    [targetDate]
  )
  
  const outboundResult = queryOne(
    "SELECT COUNT(*) as count FROM parcels WHERE DATE(outbound_time) = ? AND status = 'picked_up'",
    [targetDate]
  )
  
  const overdueResult = queryOne(
    "SELECT COUNT(*) as count FROM parcels WHERE status = 'in_station' AND inbound_time < datetime(?, '-48 hours')",
    [targetDate + ' 23:59:59']
  )
  
  const inStationResult = queryOne(
    "SELECT COUNT(*) as count FROM parcels WHERE status = 'in_station' AND DATE(inbound_time) <= ?",
    [targetDate]
  )
  
  const totalInboundResult = queryOne(
    'SELECT COUNT(*) as count FROM parcels WHERE DATE(inbound_time) <= ?',
    [targetDate]
  )
  
  const inboundCount = inboundResult?.count || 0
  const outboundCount = outboundResult?.count || 0
  const overdueCount = overdueResult?.count || 0
  const inStationCount = inStationResult?.count || 0
  const totalInbound = totalInboundResult?.count || 0
  
  const retentionRate = totalInbound > 0 
    ? parseFloat(((inStationCount / totalInbound) * 100).toFixed(2))
    : 0
  
  const overdueRate = inboundCount > 0
    ? parseFloat(((overdueCount / inboundCount) * 100).toFixed(2))
    : 0
  
  const storageFeeResult = queryOne(
    "SELECT COALESCE(SUM(amount), 0) as total FROM financial_records WHERE record_type = 'storage_fee' AND DATE(created_at) = ?",
    [targetDate]
  )
  
  const storageFeeTotal = storageFeeResult?.total || 0
  
  const stats = {
    stat_date: targetDate,
    inbound_count: inboundCount,
    outbound_count: outboundCount,
    overdue_count: overdueCount,
    retention_rate: retentionRate,
    overdue_rate: overdueRate,
    storage_fee_total: storageFeeTotal,
    in_station_count: inStationCount
  }
  
  const existing = queryOne('SELECT id FROM daily_stats WHERE stat_date = ?', [targetDate])
  if (existing) {
    execute(
      `UPDATE daily_stats 
       SET inbound_count = ?, outbound_count = ?, overdue_count = ?,
           retention_rate = ?, overdue_rate = ?, storage_fee_total = ?
       WHERE stat_date = ?`,
      [
        stats.inbound_count,
        stats.outbound_count,
        stats.overdue_count,
        stats.retention_rate,
        stats.overdue_rate,
        stats.storage_fee_total,
        targetDate
      ]
    )
  } else {
    execute(
      `INSERT INTO daily_stats (
        stat_date, inbound_count, outbound_count, overdue_count,
        retention_rate, overdue_rate, storage_fee_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        stats.stat_date,
        stats.inbound_count,
        stats.outbound_count,
        stats.overdue_count,
        stats.retention_rate,
        stats.overdue_rate,
        stats.storage_fee_total
      ]
    )
  }
  
  return stats
}

export function getMonthlyStats(month: string) {
  const targetMonth = month || dayjs().format('YYYY-MM')
  
  const startDate = `${targetMonth}-01`
  const endDate = dayjs(targetMonth).endOf('month').format('YYYY-MM-DD')
  
  const dailyData = query(
    `SELECT * FROM daily_stats
     WHERE stat_date >= ? AND stat_date <= ?
     ORDER BY stat_date`,
    [startDate, endDate]
  )
  
  const inboundTotal = dailyData.reduce((sum: number, day: any) => sum + day.inbound_count, 0)
  const outboundTotal = dailyData.reduce((sum: number, day: any) => sum + day.outbound_count, 0)
  const overdueTotal = dailyData.reduce((sum: number, day: any) => sum + day.overdue_count, 0)
  const storageFeeTotal = dailyData.reduce((sum: number, day: any) => sum + day.storage_fee_total, 0)
  
  const avgRetentionRate = dailyData.length > 0
    ? parseFloat((dailyData.reduce((sum: number, day: any) => sum + day.retention_rate, 0) / dailyData.length).toFixed(2))
    : 0
  
  const avgOverdueRate = dailyData.length > 0
    ? parseFloat((dailyData.reduce((sum: number, day: any) => sum + day.overdue_rate, 0) / dailyData.length).toFixed(2))
    : 0
  
  const byCompany = query(
    `SELECT express_company, 
            SUM(CASE WHEN record_type = 'delivery_fee' THEN amount ELSE 0 END) as delivery_fee,
            SUM(CASE WHEN record_type = 'storage_fee' THEN amount ELSE 0 END) as storage_fee,
            SUM(CASE WHEN record_type = 'return_fee' THEN amount ELSE 0 END) as return_fee,
            SUM(amount) as total_amount,
            COUNT(*) as count
     FROM financial_records
     WHERE DATE(created_at) >= ? AND DATE(created_at) <= ?
     GROUP BY express_company
     ORDER BY total_amount DESC`,
    [startDate, endDate]
  )
  
  return {
    month: targetMonth,
    inbound_total: inboundTotal,
    outbound_total: outboundTotal,
    overdue_total: overdueTotal,
    storage_fee_total: storageFeeTotal,
    avg_retention_rate: avgRetentionRate,
    avg_overdue_rate: avgOverdueRate,
    daily_data: dailyData,
    by_company: byCompany
  }
}

export function exportMonthlyReport(month: string) {
  const stats = getMonthlyStats(month)
  
  const doc = new jsPDF()
  
  doc.setFontSize(18)
  doc.text('Parcel Station Monthly Report', 105, 20, { align: 'center' })
  
  doc.setFontSize(12)
  doc.text(`Month: ${stats.month}`, 20, 35)
  doc.text(`Generated: ${dayjs().format('YYYY-MM-DD HH:mm:ss')}`, 130, 35)
  
  doc.setFontSize(14)
  doc.text('Overview', 20, 50)
  
  doc.setFontSize(11)
  const overviewData = [
    ['Metric', 'Value'],
    ['Total Inbound', `${stats.inbound_total} parcels`],
    ['Total Outbound', `${stats.outbound_total} parcels`],
    ['Total Overdue', `${stats.overdue_total} parcels`],
    ['Avg Retention Rate', `${stats.avg_retention_rate}%`],
    ['Avg Overdue Rate', `${stats.avg_overdue_rate}%`],
    ['Storage Fee Total', `¥${stats.storage_fee_total.toFixed(2)}`]
  ]
  
  let yPos = 60
  overviewData.forEach((row) => {
    doc.text(row[0], 30, yPos)
    doc.text(row[1], 100, yPos)
    yPos += 8
  })
  
  yPos += 10
  doc.setFontSize(14)
  doc.text('By Express Company', 20, yPos)
  yPos += 10
  
  doc.setFontSize(10)
  doc.text('Company', 25, yPos)
  doc.text('Delivery', 70, yPos)
  doc.text('Storage', 100, yPos)
  doc.text('Return', 130, yPos)
  doc.text('Total', 160, yPos)
  yPos += 6
  
  stats.by_company.forEach((company: any) => {
    doc.text(company.express_company || 'Unknown', 25, yPos)
    doc.text(`¥${company.delivery_fee.toFixed(2)}`, 70, yPos)
    doc.text(`¥${company.storage_fee.toFixed(2)}`, 100, yPos)
    doc.text(`¥${company.return_fee.toFixed(2)}`, 130, yPos)
    doc.text(`¥${company.total_amount.toFixed(2)}`, 160, yPos)
    yPos += 6
  })
  
  const filePath = join(app.getPath('documents'), `Monthly_Report_${stats.month}.pdf`)
  const pdfBuffer = doc.output('arraybuffer')
  writeFileSync(filePath, Buffer.from(pdfBuffer))
  
  return {
    success: true,
    file_path: filePath,
    file_name: `Monthly_Report_${stats.month}.pdf`
  }
}
