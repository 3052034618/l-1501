import initSqlJs from 'sql.js'
import { app } from 'electron'
import { join } from 'path'
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs'
import { createTables, insertInitialData } from './tables'

let db: any = null
let dbPath: string = ''

export async function initDatabase() {
  const dbDir = app.getPath('userData')
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true })
  }
  
  dbPath = join(dbDir, 'parcel-station.db')
  
  let wasmPath: string
  try {
    wasmPath = require.resolve('sql.js/dist/sql-wasm.wasm')
  } catch {
    wasmPath = join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
  }
  
  const SQL = await initSqlJs({
    locateFile: () => wasmPath
  })
  
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }
  
  createTables(db)
  insertInitialData(db)
  
  saveDatabase()
  
  return db
}

export function getDb(): any {
  if (!db) {
    throw new Error('Database not initialized')
  }
  return db
}

export function saveDatabase() {
  if (db && dbPath) {
    const data = db.export()
    const buffer = Buffer.from(data)
    writeFileSync(dbPath, buffer)
  }
}

export function query(sql: string, params: any[] = []): any[] {
  const db = getDb()
  try {
    const stmt = db.prepare(sql)
    stmt.bind(params)
    const results: any[] = []
    while (stmt.step()) {
      results.push(stmt.getAsObject())
    }
    stmt.free()
    return results
  } catch (error) {
    console.error('Query error:', error)
    console.error('SQL:', sql)
    console.error('Params:', params)
    throw error
  }
}

export function queryOne(sql: string, params: any[] = []): any {
  const results = query(sql, params)
  return results.length > 0 ? results[0] : null
}

export function execute(sql: string, params: any[] = []): { changes: number; lastInsertRowid: number } {
  const db = getDb()
  try {
    const stmt = db.prepare(sql)
    stmt.run(params)
    stmt.free()
    
    const lastId = queryOne('SELECT last_insert_rowid() as id')?.id || 0
    const changes = db.getRowsModified()
    
    saveDatabase()
    
    return { changes, lastInsertRowid: lastId }
  } catch (error) {
    console.error('Execute error:', error)
    console.error('SQL:', sql)
    console.error('Params:', params)
    throw error
  }
}

export function exec(sql: string) {
  const db = getDb()
  db.exec(sql)
  saveDatabase()
}
