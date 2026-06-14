import { queryOne, exec, query } from './index'

export function createTables(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      real_name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS lockers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      locker_no TEXT UNIQUE NOT NULL,
      locker_type TEXT NOT NULL,
      size_type TEXT NOT NULL,
      is_refrigerated INTEGER DEFAULT 0,
      status TEXT DEFAULT 'empty',
      location TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS parcels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waybill_no TEXT UNIQUE NOT NULL,
      express_company TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      size_type TEXT NOT NULL,
      is_refrigerated INTEGER DEFAULT 0,
      weight REAL,
      locker_id INTEGER,
      pickup_code TEXT UNIQUE,
      status TEXT DEFAULT 'in_station',
      inbound_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      outbound_time DATETIME,
      pickup_attempts INTEGER DEFAULT 0,
      is_locked INTEGER DEFAULT 0,
      storage_fee REAL DEFAULT 0,
      reminder_count INTEGER DEFAULT 0,
      last_reminder_time DATETIME,
      courier_id INTEGER,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (locker_id) REFERENCES lockers(id)
    );

    CREATE TABLE IF NOT EXISTS return_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      return_no TEXT UNIQUE NOT NULL,
      original_waybill_no TEXT,
      sender_name TEXT NOT NULL,
      sender_phone TEXT NOT NULL,
      sender_address TEXT NOT NULL,
      recipient_name TEXT,
      recipient_phone TEXT,
      recipient_address TEXT,
      express_company TEXT,
      size_type TEXT,
      weight REAL,
      status TEXT DEFAULT 'pending',
      courier_id INTEGER,
      pickup_time_window TEXT,
      actual_pickup_time DATETIME,
      return_fee REAL DEFAULT 0,
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_type TEXT NOT NULL,
      express_company TEXT NOT NULL,
      amount REAL NOT NULL,
      parcel_id INTEGER,
      return_id INTEGER,
      fee_type TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      settlement_no TEXT UNIQUE NOT NULL,
      express_company TEXT NOT NULL,
      settlement_month TEXT NOT NULL,
      delivery_fee REAL DEFAULT 0,
      storage_fee REAL DEFAULT 0,
      return_fee REAL DEFAULT 0,
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      order_type TEXT NOT NULL,
      related_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'pending',
      handler_id INTEGER,
      handle_result TEXT,
      handled_at DATETIME,
      created_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS daily_stats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stat_date TEXT UNIQUE NOT NULL,
      inbound_count INTEGER DEFAULT 0,
      outbound_count INTEGER DEFAULT 0,
      overdue_count INTEGER DEFAULT 0,
      retention_rate REAL DEFAULT 0,
      overdue_rate REAL DEFAULT 0,
      storage_fee_total REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sms_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone TEXT NOT NULL,
      content TEXT NOT NULL,
      sms_type TEXT NOT NULL,
      status TEXT DEFAULT 'sent',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
  
  try {
    db.exec('CREATE INDEX IF NOT EXISTS idx_parcels_status ON parcels(status)')
    db.exec('CREATE INDEX IF NOT EXISTS idx_parcels_pickup_code ON parcels(pickup_code)')
    db.exec('CREATE INDEX IF NOT EXISTS idx_parcels_inbound_time ON parcels(inbound_time)')
    db.exec('CREATE INDEX IF NOT EXISTS idx_lockers_status ON lockers(status)')
    db.exec('CREATE INDEX IF NOT EXISTS idx_financial_company ON financial_records(express_company)')
  } catch (e) {
    console.log('Index creation skipped:', e)
  }
}

export function insertInitialData(db: any) {
  const userCount = db.exec('SELECT COUNT(*) as count FROM users')
  const count = userCount && userCount[0] && userCount[0].values && userCount[0].values[0] && userCount[0].values[0][0]
  
  if (!count || count === 0) {
    db.run(`INSERT INTO users (username, password, real_name, role, phone) VALUES (?, ?, ?, ?, ?)`, 
      ['admin', 'admin123', '系统管理员', 'admin', '13800000000'])
    db.run(`INSERT INTO users (username, password, real_name, role, phone) VALUES (?, ?, ?, ?, ?)`,
      ['courier1', '123456', '快递员张三', 'courier', '13800000001'])
    db.run(`INSERT INTO users (username, password, real_name, role, phone) VALUES (?, ?, ?, ?, ?)`,
      ['courier2', '123456', '快递员李四', 'courier', '13800000002'])
    db.run(`INSERT INTO users (username, password, real_name, role, phone) VALUES (?, ?, ?, ?, ?)`,
      ['user1', '123456', '普通用户王五', 'user', '13800000003'])
  }

  const lockerCountResult = db.exec('SELECT COUNT(*) as count FROM lockers')
  const lockerCount = lockerCountResult && lockerCountResult[0] && lockerCountResult[0].values && lockerCountResult[0].values[0] && lockerCountResult[0].values[0][0]
  
  if (!lockerCount || lockerCount === 0) {
    const sizeTypes = ['small', 'medium', 'large']
    
    for (let i = 1; i <= 30; i++) {
      const sizeType = sizeTypes[(i - 1) % 3]
      const col = Math.ceil(i / 10)
      const row = ((i - 1) % 10) + 1
      db.run(`INSERT INTO lockers (locker_no, locker_type, size_type, is_refrigerated, location) VALUES (?, ?, ?, ?, ?)`,
        [`A${String(i).padStart(3, '0')}`, 'locker', sizeType, 0, `A区${col}列${row}层`])
    }
    
    for (let i = 1; i <= 10; i++) {
      const sizeType = sizeTypes[(i - 1) % 3]
      db.run(`INSERT INTO lockers (locker_no, locker_type, size_type, is_refrigerated, location) VALUES (?, ?, ?, ?, ?)`,
        [`B${String(i).padStart(3, '0')}`, 'locker', sizeType, 1, `B区冷藏区${i}号`])
    }
    
    for (let i = 1; i <= 20; i++) {
      const sizeType = sizeTypes[(i - 1) % 3]
      db.run(`INSERT INTO lockers (locker_no, locker_type, size_type, is_refrigerated, location) VALUES (?, ?, ?, ?, ?)`,
        [`S${String(i).padStart(3, '0')}`, 'shelf', sizeType, 0, `货架区${i}号`])
    }
  }
}
