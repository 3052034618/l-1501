import { queryOne, query, execute } from '../database'

export function login(username: string, password: string) {
  const user = queryOne(
    'SELECT * FROM users WHERE username = ? AND password = ? AND status = ?',
    [username, password, 'active']
  )
  
  if (user) {
    const { password: _, ...userInfo } = user
    return userInfo
  }
  return null
}

export function getUserList(params: any = {}) {
  const { page = 1, pageSize = 20, role, keyword } = params
  
  let whereSql = 'WHERE 1=1'
  const queryParams: any[] = []
  
  if (role) {
    whereSql += ' AND role = ?'
    queryParams.push(role)
  }
  if (keyword) {
    whereSql += ' AND (username LIKE ? OR real_name LIKE ? OR phone LIKE ?)'
    queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  
  const totalResult = queryOne(`SELECT COUNT(*) as count FROM users ${whereSql}`, queryParams)
  
  const offset = (page - 1) * pageSize
  const list = query(
    `SELECT id, username, real_name, role, phone, status, created_at 
     FROM users ${whereSql}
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

export function createUser(user: any) {
  const result = execute(
    `INSERT INTO users (username, password, real_name, role, phone)
     VALUES (?, ?, ?, ?, ?)`,
    [user.username, user.password || '123456', user.real_name, user.role, user.phone]
  )
  
  return { id: result.lastInsertRowid, ...user }
}

export function updateUser(user: any) {
  const fields: string[] = []
  const values: any[] = []
  
  if (user.real_name !== undefined) {
    fields.push('real_name = ?')
    values.push(user.real_name)
  }
  if (user.role !== undefined) {
    fields.push('role = ?')
    values.push(user.role)
  }
  if (user.phone !== undefined) {
    fields.push('phone = ?')
    values.push(user.phone)
  }
  if (user.status !== undefined) {
    fields.push('status = ?')
    values.push(user.status)
  }
  if (user.password) {
    fields.push('password = ?')
    values.push(user.password)
  }
  
  fields.push('updated_at = CURRENT_TIMESTAMP')
  values.push(user.id)
  
  execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values)
  
  return { success: true }
}

export function deleteUser(id: number) {
  execute('DELETE FROM users WHERE id = ?', [id])
  return { success: true }
}

export function getCourierList() {
  const list = query(
    `SELECT id, username, real_name, phone 
     FROM users 
     WHERE role = 'courier' AND status = 'active'
     ORDER BY id`
  )
  return list
}
