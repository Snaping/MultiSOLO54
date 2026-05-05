import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import log from 'electron-log'
import { DatabaseService } from './services/database'
import { ImapService } from './services/imap'
import { SmtpService } from './services/smtp'
import { SearchService } from './services/search'

log.initialize()
log.info('Application starting...')

process.on('uncaughtException', (error) => {
  log.error('Uncaught Exception:', error)
  app.exit(1)
})

process.on('unhandledRejection', (reason) => {
  log.error('Unhandled Rejection:', reason)
})

let mainWindow: BrowserWindow | null = null
let db: DatabaseService
let imap: ImapService
let smtp: SmtpService
let search: SearchService

const isDev = process.env.NODE_ENV !== 'production' || !app.isPackaged

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    frame: true,
    show: false
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    log.info('Main window shown')
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

async function initServices() {
  const userDataPath = app.getPath('userData')
  db = new DatabaseService(userDataPath)
  await db.initialize()
  search = new SearchService()
  imap = new ImapService(db, search)
  smtp = new SmtpService()
  log.info('Services initialized')
}

function setupIpcHandlers() {
  ipcMain.handle('db:getAccounts', async () => {
    return db.getAccounts()
  })

  ipcMain.handle('db:addAccount', async (_, account) => {
    return db.addAccount(account)
  })

  ipcMain.handle('db:updateAccount', async (_, account) => {
    return db.updateAccount(account)
  })

  ipcMain.handle('db:deleteAccount', async (_, accountId) => {
    return db.deleteAccount(accountId)
  })

  ipcMain.handle('db:getFolders', async (_, accountId) => {
    return db.getFolders(accountId)
  })

  ipcMain.handle('db:getEmails', async (_, folderId, limit, offset) => {
    return db.getEmails(folderId, limit, offset)
  })

  ipcMain.handle('db:getEmailById', async (_, emailId) => {
    return db.getEmailById(emailId)
  })

  ipcMain.handle('db:updateEmail', async (_, email) => {
    return db.updateEmail(email)
  })

  ipcMain.handle('db:getFilters', async (_, accountId) => {
    return db.getFilters(accountId)
  })

  ipcMain.handle('db:addFilter', async (_, filter) => {
    return db.addFilter(filter)
  })

  ipcMain.handle('db:updateFilter', async (_, filter) => {
    return db.updateFilter(filter)
  })

  ipcMain.handle('db:deleteFilter', async (_, filterId) => {
    return db.deleteFilter(filterId)
  })

  ipcMain.handle('imap:connect', async (_, account) => {
    try {
      await imap.connect(account)
      return { success: true }
    } catch (error: any) {
      log.error('IMAP connect error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('imap:syncEmails', async (_, accountId, folderId) => {
    try {
      const emails = await imap.syncEmails(accountId, folderId)
      return { success: true, emails }
    } catch (error: any) {
      log.error('IMAP sync error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('imap:fetchEmailBody', async (_, accountId, uid) => {
    try {
      const body = await imap.fetchEmailBody(accountId, uid)
      return { success: true, body }
    } catch (error: any) {
      log.error('IMAP fetch body error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('imap:deleteEmail', async (_, accountId, uid) => {
    try {
      await imap.deleteEmail(accountId, uid)
      return { success: true }
    } catch (error: any) {
      log.error('IMAP delete error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('imap:moveEmail', async (_, accountId, uid, destFolder) => {
    try {
      await imap.moveEmail(accountId, uid, destFolder)
      return { success: true }
    } catch (error: any) {
      log.error('IMAP move error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('imap:setFlags', async (_, accountId, uid, flags) => {
    try {
      await imap.setFlags(accountId, uid, flags)
      return { success: true }
    } catch (error: any) {
      log.error('IMAP set flags error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('smtp:sendEmail', async (_, account, email) => {
    try {
      await smtp.sendEmail(account, email)
      return { success: true }
    } catch (error: any) {
      log.error('SMTP send error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('search:indexEmails', async (_, emails) => {
    try {
      search.indexEmails(emails)
      return { success: true }
    } catch (error: any) {
      log.error('Search index error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('search:searchEmails', async (_, query, accountId?) => {
    try {
      const results = search.search(query, accountId)
      return { success: true, results }
    } catch (error: any) {
      log.error('Search error:', error)
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('dialog:showMessage', async (_, options) => {
    if (!mainWindow) return { response: 0 }
    return dialog.showMessageBox(mainWindow, options)
  })
}

app.whenReady().then(async () => {
  log.info('App ready')
  await initServices()
  setupIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  log.info('Application quitting')
  if (imap) imap.closeAll()
})
