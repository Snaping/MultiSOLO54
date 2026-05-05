import Imap from 'imap'
import { simpleParser } from 'mailparser'
import log from 'electron-log'
import { v4 as uuidv4 } from 'uuid'
import { DatabaseService, Account, Email, Folder } from './database'
import { SearchService } from './search'

export class ImapService {
  private connections: Map<string, Imap> = new Map()
  private db: DatabaseService
  private search: SearchService

  constructor(db: DatabaseService, search: SearchService) {
    this.db = db
    this.search = search
  }

  async connect(account: Account): Promise<void> {
    try {
      const imapConfig: Imap.Config = {
        user: account.username,
        password: account.password,
        host: account.imapHost,
        port: account.imapPort,
        tls: account.useSSL,
        tlsOptions: { rejectUnauthorized: false }
      }

      const imap = new Imap(imapConfig)

      return new Promise((resolve, reject) => {
        imap.once('ready', () => {
          log.info(`IMAP connected for account: ${account.email}`)
          this.connections.set(account.id, imap)
          resolve()
        })

        imap.once('error', (err: Error) => {
          log.error(`IMAP error for account ${account.email}:`, err)
          reject(err)
        })

        imap.connect()
      })
    } catch (error) {
      log.error('IMAP connect error:', error)
      throw error
    }
  }

  async syncEmails(accountId: string, folderId: string): Promise<Email[]> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    const folder = this.db.getFolders(accountId).find(f => f.id === folderId)
    if (!folder) {
      throw new Error('Folder not found')
    }

    const emails: Email[] = []

    return new Promise((resolve, reject) => {
      imap.openBox(folder.path, true, async (err, box) => {
        if (err) {
          log.error('Error opening box:', err)
          reject(err)
          return
        }

        const fetch = imap.seq.fetch(`${box.messages.total - 100}:${box.messages.total}`, {
          bodies: 'HEADER.FIELDS (FROM TO CC SUBJECT DATE MESSAGE-ID)',
          struct: true
        })

        fetch.on('message', (msg: Imap.ImapMessage, seqno: number) => {
          msg.on('body', (stream: NodeJS.ReadableStream, info: any) => {
            simpleParser(stream, (err: Error | null, parsed: any) => {
              if (err) {
                log.error('Error parsing email:', err)
                return
              }

              const email: Email = {
                id: uuidv4(),
                accountId,
                messageId: parsed.messageId || uuidv4(),
                folderId,
                from: parsed.from?.text || '',
                to: parsed.to?.text || '',
                cc: parsed.cc?.text || '',
                bcc: '',
                subject: parsed.subject || '',
                body: parsed.text || '',
                bodyHtml: parsed.html || '',
                date: parsed.date?.toISOString() || new Date().toISOString(),
                flags: JSON.stringify([]),
                hasAttachments: parsed.attachments?.length > 0 ? 1 : 0,
                isRead: 0,
                isFlagged: 0,
                isDeleted: 0,
                size: info.size,
                uid: 0
              }

              emails.push(email)
              this.db.addEmail(email)
            })
          })
        })

        fetch.once('error', (err: Error) => {
          log.error('Fetch error:', err)
          reject(err)
        })

        fetch.once('end', () => {
          if (emails.length > 0) {
            this.search.indexEmails(emails)
          }
          log.info(`Synced ${emails.length} emails for folder ${folder.name}`)
          resolve(emails)
        })
      })
    })
  }

  async fetchEmailBody(accountId: string, uid: number): Promise<string> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    return new Promise((resolve, reject) => {
      const fetch = imap.fetch(uid, {
        bodies: '',
        struct: true
      })

      fetch.on('message', (msg: Imap.ImapMessage, seqno: number) => {
        msg.on('body', (stream: NodeJS.ReadableStream, info: any) => {
          simpleParser(stream, (err: Error | null, parsed: any) => {
            if (err) {
              reject(err)
              return
            }
            resolve(parsed.html || parsed.text)
          })
        })
      })

      fetch.once('error', (err: Error) => {
        reject(err)
      })
    })
  }

  async deleteEmail(accountId: string, uid: number): Promise<void> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    return new Promise((resolve, reject) => {
      imap.addFlags(uid, '\\Deleted', (err: Error) => {
        if (err) {
          reject(err)
        } else {
          imap.expunge((err: Error) => {
            if (err) {
              reject(err)
            } else {
              resolve()
            }
          })
        }
      })
    })
  }

  async moveEmail(accountId: string, uid: number, destFolder: string): Promise<void> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    return new Promise((resolve, reject) => {
      imap.move(uid, destFolder, (err: Error) => {
        if (err) {
          reject(err)
        } else {
          resolve()
        }
      })
    })
  }

  async setFlags(accountId: string, uid: number, flags: string[]): Promise<void> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    return new Promise((resolve, reject) => {
      imap.setFlags(uid, flags, (err: Error) => {
        if (err) {
          reject(err)
        } else {
          resolve()
        }
      })
    })
  }

  async fetchFolders(accountId: string): Promise<Folder[]> {
    const imap = this.connections.get(accountId)
    if (!imap) {
      throw new Error('IMAP connection not established')
    }

    return new Promise((resolve, reject) => {
      imap.getBoxes((err: Error, boxes: any) => {
        if (err) {
          reject(err)
          return
        }

        const folders: Folder[] = []
        const processBox = (boxes: any, path: string = '') => {
          for (const [name, box] of Object.entries(boxes)) {
            const fullPath = path ? `${path}${name}` : name
            const boxData = box as any
            const type = this.getFolderType(name)

            folders.push({
              id: uuidv4(),
              accountId,
              name,
              path: fullPath,
              type,
              totalEmails: boxData.messages?.total || 0,
              unreadCount: boxData.messages?.unseen || 0
            })

            if (boxData.children) {
              processBox(boxData.children, `${fullPath}`)
            }
          }
        }

        processBox(boxes)
        resolve(folders)
      })
    })
  }

  private getFolderType(name: string): 'inbox' | 'sent' | 'drafts' | 'trash' | 'custom' {
    const lowerName = name.toLowerCase()
    if (lowerName === 'inbox') return 'inbox'
    if (lowerName === 'sent' || lowerName === '[gmail]/sent' || lowerName === 'sent mail') return 'sent'
    if (lowerName === 'drafts' || lowerName === '[gmail]/drafts') return 'drafts'
    if (lowerName === 'trash' || lowerName === '[gmail]/trash' || lowerName === 'deleted') return 'trash'
    return 'custom'
  }

  closeAll(): void {
    for (const [accountId, imap] of this.connections) {
      try {
        imap.end()
        log.info(`IMAP connection closed for account: ${accountId}`)
      } catch (error) {
        log.error(`Error closing IMAP for account ${accountId}:`, error)
      }
    }
    this.connections.clear()
  }
}
