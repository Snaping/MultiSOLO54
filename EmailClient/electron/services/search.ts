import FlexSearch from 'flexsearch'
import log from 'electron-log'
import { Email } from './database'

export class SearchService {
  private index: FlexSearch.Index
  private emailMap: Map<string, Email>

  constructor() {
    this.index = new FlexSearch.Index({
      tokenize: 'forward',
      resolution: 9,
      cache: true
    })
    this.emailMap = new Map()
  }

  indexEmails(emails: Email[]): void {
    try {
      emails.forEach(email => {
        const searchContent = `${email.from} ${email.to} ${email.subject} ${email.body}`.toLowerCase()
        this.index.add(email.id, searchContent)
        this.emailMap.set(email.id, email)
      })
      log.info(`Indexed ${emails.length} emails`)
    } catch (error) {
      log.error('Error indexing emails:', error)
    }
  }

  search(query: string, accountId?: string): Email[] {
    try {
      if (!query.trim()) {
        return []
      }

      const lowerQuery = query.toLowerCase()
      const results = this.index.search(lowerQuery, { limit: 100 })

      let emails: Email[] = []
      results.forEach((result: any) => {
        const emailId = typeof result === 'string' ? result : result.id || result
        const email = this.emailMap.get(emailId)
        if (email) {
          if (!accountId || email.accountId === accountId) {
            emails.push(email)
          }
        }
      })

      return emails
    } catch (error) {
      log.error('Search error:', error)
      return []
    }
  }

  removeEmail(emailId: string): void {
    try {
      this.index.remove(emailId)
      this.emailMap.delete(emailId)
    } catch (error) {
      log.error('Error removing email from index:', error)
    }
  }

  clearIndex(): void {
    this.emailMap.clear()
    this.index = new FlexSearch.Index({
      tokenize: 'forward',
      resolution: 9,
      cache: true
    })
  }
}
