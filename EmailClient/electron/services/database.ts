import initSqlJs, { Database as SqlJsDatabase } from 'sql.js'
import path from 'path'
import fs from 'fs'
import { app } from 'electron'
import log from 'electron-log'
import { v4 as uuidv4 } from 'uuid'

export interface Account {
  id: string
  name: string
  email: string
  imapHost: string
  imapPort: number
  smtpHost: string
  smtpPort: number
  username: string
  password: string
  useSSL: boolean
  isDefault: boolean
  createdAt: string
}

export interface Folder {
  id: string
  accountId: string
  name: string
  path: string
  type: 'inbox' | 'sent' | 'drafts' | 'trash' | 'custom'
  totalEmails: number
  unreadCount: number
}

export interface Email {
  id: string
  accountId: string
  messageId: string
  folderId: string
  from: string
  to: string
  cc: string
  bcc: string
  subject: string
  body: string
  bodyHtml: string
  date: string
  flags: string
  hasAttachments: number
  isRead: number
  isFlagged: number
  isDeleted: number
  size: number
  uid: number
}

export interface Filter {
  id: string
  accountId: string
  name: string
  conditions: string
  actions: string
  isEnabled: number
  order: number
}

export class DatabaseService {
  private db: SqlJsDatabase | null = null
  private dbPath: string
  private SQL: any = null

  constructor(userDataPath: string) {
    this.dbPath = path.join(userDataPath, 'mailvault.db')
  }

  async initialize(): Promise<void> {
    try {
      let wasmBinary: Buffer | undefined

      try {
        const wasmPath = path.join(__dirname, 'sql-wasm.wasm')
        if (fs.existsSync(wasmPath)) {
          wasmBinary = fs.readFileSync(wasmPath)
        }
      } catch (e) {
        log.info('Local WASM not found, using default')
      }

      if (!wasmBinary) {
        try {
          const wasmPath = path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
          if (fs.existsSync(wasmPath)) {
            wasmBinary = fs.readFileSync(wasmPath)
          }
        } catch (e) {
          log.info('Node modules WASM not found')
        }
      }

      if (wasmBinary) {
        this.SQL = await initSqlJs({
          locateFile: () => '',
          wasmBinary
        })
      } else {
        this.SQL = await initSqlJs()
      }

      if (fs.existsSync(this.dbPath)) {
        const buffer = fs.readFileSync(this.dbPath)
        this.db = new this.SQL.Database(buffer)
      } else {
        this.db = new this.SQL.Database()
      }

      this.createTables()
      this.saveToFile()
      log.info('Database initialized at:', this.dbPath)
    } catch (error) {
      log.error('Database initialization error:', error)
      throw error
    }
  }

  private saveToFile(): void {
    if (!this.db) return
    try {
      const data = this.db.export()
      const buffer = Buffer.from(data)
      fs.writeFileSync(this.dbPath, buffer)
    } catch (error) {
      log.error('Error saving database:', error)
    }
  }

  private createTables(): void {
    if (!this.db) return

    this.db.run(`
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        imapHost TEXT NOT NULL,
        imapPort INTEGER NOT NULL,
        smtpHost TEXT NOT NULL,
        smtpPort INTEGER NOT NULL,
        username TEXT NOT NULL,
        password TEXT NOT NULL,
        useSSL INTEGER DEFAULT 1,
        isDefault INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL
      )
    `)

    this.db.run(`
      CREATE TABLE IF NOT EXISTS folders (
        id TEXT PRIMARY KEY,
        accountId TEXT NOT NULL,
        name TEXT NOT NULL,
        path TEXT NOT NULL,
        type TEXT NOT NULL,
        totalEmails INTEGER DEFAULT 0,
        unreadCount INTEGER DEFAULT 0,
        FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
      )
    `)

    this.db.run(`
      CREATE TABLE IF NOT EXISTS emails (
        id TEXT PRIMARY KEY,
        accountId TEXT NOT NULL,
        messageId TEXT NOT NULL,
        folderId TEXT NOT NULL,
        from TEXT NOT NULL,
        to TEXT NOT NULL,
        cc TEXT,
        bcc TEXT,
        subject TEXT,
        body TEXT,
        bodyHtml TEXT,
        date TEXT NOT NULL,
        flags TEXT,
        hasAttachments INTEGER DEFAULT 0,
        isRead INTEGER DEFAULT 0,
        isFlagged INTEGER DEFAULT 0,
        isDeleted INTEGER DEFAULT 0,
        size INTEGER DEFAULT 0,
        uid INTEGER,
        FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE,
        FOREIGN KEY (folderId) REFERENCES folders(id) ON DELETE CASCADE
      )
    `)

    this.db.run(`
      CREATE TABLE IF NOT EXISTS filters (
        id TEXT PRIMARY KEY,
        accountId TEXT NOT NULL,
        name TEXT NOT NULL,
        conditions TEXT NOT NULL,
        actions TEXT NOT NULL,
        isEnabled INTEGER DEFAULT 1,
        order INTEGER DEFAULT 0,
        FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
      )
    `)

    this.db.run(`CREATE INDEX IF NOT EXISTS idx_emails_folderId ON emails(folderId)`)
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_emails_accountId ON emails(accountId)`)
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_emails_date ON emails(date)`)
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_folders_accountId ON folders(accountId)`)
  }

  getAccounts(): Account[] {
    if (!this.db) return []
    const result = this.db.exec('SELECT * FROM accounts ORDER BY createdAt DESC')
    if (result.length === 0) return []

    const columns = result[0].columns
    return result[0].values.map(row => {
      const obj: any = {}
      columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj as Account
    })
  }

  addAccount(account: Omit<Account, 'id' | 'createdAt'>): Account {
    if (!this.db) throw new Error('Database not initialized')
    const id = uuidv4()
    const createdAt = new Date().toISOString()

    this.db.run(`
      INSERT INTO accounts (id, name, email, imapHost, imapPort, smtpHost, smtpPort, username, password, useSSL, isDefault, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, account.name, account.email, account.imapHost, account.imapPort, account.smtpHost, account.smtpPort, account.username, account.password, account.useSSL ? 1 : 0, account.isDefault ? 1 : 0, createdAt])

    const defaultFolders = [
      { name: 'INBOX', path: 'INBOX', type: 'inbox' as const },
      { name: 'Sent', path: 'Sent', type: 'sent' as const },
      { name: 'Drafts', path: 'Drafts', type: 'drafts' as const },
      { name: 'Trash', path: 'Trash', type: 'trash' as const }
    ]
    defaultFolders.forEach(folder => {
      this.addFolder({
        id: uuidv4(),
        accountId: id,
        name: folder.name,
        path: folder.path,
        type: folder.type,
        totalEmails: 0,
        unreadCount: 0
      })
    })

    this.saveToFile()
    return { ...account, id, createdAt }
  }

  updateAccount(account: Account): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run(`
      UPDATE accounts SET name = ?, email = ?, imapHost = ?, imapPort = ?, smtpHost = ?, smtpPort = ?, username = ?, password = ?, useSSL = ?, isDefault = ?
      WHERE id = ?
    `, [account.name, account.email, account.imapHost, account.imapPort, account.smtpHost, account.smtpPort, account.username, account.password, account.useSSL ? 1 : 0, account.isDefault ? 1 : 0, account.id])
    this.saveToFile()
  }

  deleteAccount(accountId: string): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run('DELETE FROM accounts WHERE id = ?', [accountId])
    this.saveToFile()
  }

  getFolders(accountId: string): Folder[] {
    if (!this.db) return []
    const result = this.db.exec('SELECT * FROM folders WHERE accountId = ? ORDER BY name', [accountId])
    if (result.length === 0) return []

    const columns = result[0].columns
    return result[0].values.map(row => {
      const obj: any = {}
      columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj as Folder
    })
  }

  addFolder(folder: Folder): Folder {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run(`
      INSERT INTO folders (id, accountId, name, path, type, totalEmails, unreadCount)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [folder.id, folder.accountId, folder.name, folder.path, folder.type, folder.totalEmails, folder.unreadCount])
    this.saveToFile()
    return folder
  }

  updateFolder(folder: Folder): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run(`
      UPDATE folders SET name = ?, path = ?, type = ?, totalEmails = ?, unreadCount = ?
      WHERE id = ?
    `, [folder.name, folder.path, folder.type, folder.totalEmails, folder.unreadCount, folder.id])
    this.saveToFile()
  }

  getEmails(folderId: string, limit = 50, offset = 0): Email[] {
    if (!this.db) return []
    const result = this.db.exec(`
      SELECT * FROM emails WHERE folderId = ? AND isDeleted = 0
      ORDER BY date DESC LIMIT ? OFFSET ?
    `, [folderId, limit, offset])
    if (result.length === 0) return []

    const columns = result[0].columns
    return result[0].values.map(row => {
      const obj: any = {}
      columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj as Email
    })
  }

  getEmailById(emailId: string): Email | null {
    if (!this.db) return null
    const result = this.db.exec('SELECT * FROM emails WHERE id = ?', [emailId])
    if (result.length === 0 || result[0].values.length === 0) return null

    const columns = result[0].columns
    const row = result[0].values[0]
    const obj: any = {}
    columns.forEach((col, i) => {
      obj[col] = row[i]
    })
    return obj as Email
  }

  addEmail(email: Email): Email {
    if (!this.db) throw new Error('Database not initialized')

    this.db.run(`
      INSERT OR REPLACE INTO emails (id, accountId, messageId, folderId, from, to, cc, bcc, subject, body, bodyHtml, date, flags, hasAttachments, isRead, isFlagged, isDeleted, size, uid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [email.id, email.accountId, email.messageId, email.folderId, email.from, email.to, email.cc, email.bcc, email.subject, email.body, email.bodyHtml, email.date, email.flags, email.hasAttachments, email.isRead, email.isFlagged, email.isDeleted, email.size, email.uid])

    this.saveToFile()
    return email
  }

  updateEmail(email: Email): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run(`
      UPDATE emails SET folderId = ?, isRead = ?, isFlagged = ?, isDeleted = ?, flags = ?
      WHERE id = ?
    `, [email.folderId, email.isRead, email.isFlagged, email.isDeleted, email.flags, email.id])
    this.saveToFile()
  }

  deleteEmailPermanently(emailId: string): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run('DELETE FROM emails WHERE id = ?', [emailId])
    this.saveToFile()
  }

  getFilters(accountId: string): Filter[] {
    if (!this.db) return []
    const result = this.db.exec('SELECT * FROM filters WHERE accountId = ? ORDER BY order', [accountId])
    if (result.length === 0) return []

    const columns = result[0].columns
    return result[0].values.map(row => {
      const obj: any = {}
      columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj as Filter
    })
  }

  addFilter(filter: Omit<Filter, 'id'>): Filter {
    if (!this.db) throw new Error('Database not initialized')
    const id = uuidv4()
    this.db.run(`
      INSERT INTO filters (id, accountId, name, conditions, actions, isEnabled, order)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, filter.accountId, filter.name, filter.conditions, filter.actions, filter.isEnabled, filter.order])
    this.saveToFile()
    return { ...filter, id }
  }

  updateFilter(filter: Filter): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run(`
      UPDATE filters SET name = ?, conditions = ?, actions = ?, isEnabled = ?, order = ?
      WHERE id = ?
    `, [filter.name, filter.conditions, filter.actions, filter.isEnabled, filter.order, filter.id])
    this.saveToFile()
  }

  deleteFilter(filterId: string): void {
    if (!this.db) throw new Error('Database not initialized')
    this.db.run('DELETE FROM filters WHERE id = ?', [filterId])
    this.saveToFile()
  }

  getAllEmailsForIndexing(accountId?: string): Email[] {
    if (!this.db) return []
    let result
    if (accountId) {
      result = this.db.exec('SELECT * FROM emails WHERE isDeleted = 0 AND accountId = ?', [accountId])
    } else {
      result = this.db.exec('SELECT * FROM emails WHERE isDeleted = 0')
    }
    if (result.length === 0) return []

    const columns = result[0].columns
    return result[0].values.map(row => {
      const obj: any = {}
      columns.forEach((col, i) => {
        obj[col] = row[i]
      })
      return obj as Email
    })
  }
}
