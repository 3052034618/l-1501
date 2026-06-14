import { query, execute, queryOne } from '../database'

export function getLockerList(params: any = {}) {
  const { page = 1, pageSize = 20, status, sizeType, isRefrigerated, lockerType } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (status) {
    whereSql += ' AND status = ?'
    queryParams.push(status)
  }
  if (sizeType) {
    whereSql += ' AND size_type = ?'
    queryParams.push(sizeType)
  }
  if (isRefrigerated !== undefined) {
    whereSql += ' AND is_refrigerated = ?'
    queryParams.push(isRefrigerated ? 1 : 0)
  }
  if (lockerType) {
    whereSql += ' AND locker_type = ?'
    queryParams.push(lockerType)
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM lockers ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT * FROM lockers ${whereSql}
     ORDER BY locker_no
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

export function getLockerStatus() {
  const stats = query(`
    SELECT 
      status,
      COUNT(*) as count
    FROM lockers
    GROUP BY status
  `) as { status: string, count: number }[]
  
  const sizeStats = query(`
    SELECT 
      size_type,
      status,
      COUNT(*) as count
    FROM lockers
    GROUP BY size_type, status
    ORDER BY size_type, status
  `)
  
  const result: any = {
    total: 0,
    empty: 0,
    occupied: 0,
    maintenance: 0,
    bySize: {}
  }
  
  stats.forEach((item: any) => {
    result.total += item.count
    result[item.status] = item.count
  })
  
  sizeStats.forEach((item: any) => {
    if (!result.bySize[item.size_type]) {
      result.bySize[item.size_type] = { total: 0, empty: 0, occupied: 0 }
    }
    result.bySize[item.size_type].total += item.count
    if (item.status === 'empty') {
      result.bySize[item.size_type].empty += item.count
    } else if (item.status === 'occupied') {
      result.bySize[item.size_type].occupied += item.count
    }
  })
  
  return result
}

export function findAvailableLocker(sizeType: string, isRefrigerated: boolean = false): any {
  let locker = queryOne(
    `SELECT * FROM lockers 
     WHERE status = 'empty' 
       AND size_type = ? 
       AND is_refrigerated = ?
     ORDER BY locker_no
     LIMIT 1`,
    [sizeType, isRefrigerated ? 1 : 0]
  )
  
  if (!locker && sizeType !== 'large') {
    const upgradeSize = sizeType === 'small' ? 'medium' : 'large'
    locker = queryOne(
      `SELECT * FROM lockers 
       WHERE status = 'empty' 
         AND size_type = ? 
         AND is_refrigerated = ?
       ORDER BY locker_no
       LIMIT 1`,
      [upgradeSize, isRefrigerated ? 1 : 0]
    )
  }
  
  if (!locker) {
    locker = queryOne(
      `SELECT * FROM lockers 
       WHERE status = 'empty' 
         AND locker_type = 'shelf'
         AND size_type = ?
       ORDER BY locker_no
       LIMIT 1`,
      [sizeType]
    )
  }
  
  return locker
}

export function updateLocker(locker: any) {
  const fields: string[] = []
  const values: any[] = []
  
  if (locker.status !== undefined) {
    fields.push('status = ?')
    values.push(locker.status)
  }
  if (locker.location !== undefined) {
    fields.push('location = ?')
    values.push(locker.location)
  }
  
  fields.push('updated_at = CURRENT_TIMESTAMP')
  values.push(locker.id)
  
  execute(`UPDATE lockers SET ${fields.join(', ')} WHERE id = ?`, values)
  
  return { success: true }
}

export function occupyLocker(lockerId: number) {
  execute(
    "UPDATE lockers SET status = 'occupied', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [lockerId]
  )
}

export function releaseLocker(lockerId: number) {
  execute(
    "UPDATE lockers SET status = 'empty', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [lockerId]
  )
}
