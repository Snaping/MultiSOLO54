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

export interface FilterCondition {
  field: 'from' | 'to' | 'cc' | 'subject' | 'body' | 'date' | 'hasAttachment'
  operator: 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan'
  value: string
}

export interface FilterAction {
  type: 'moveTo' | 'markAsRead' | 'flag' | 'delete' | 'label'
  value: string
}

export interface Filter {
  id: string
  accountId: string
  name: string
  conditions: FilterCondition[]
  actions: FilterAction[]
  isEnabled: boolean
  order: number
}

export interface EmailCompose {
  to: string[]
  cc: string[]
  bcc: string[]
  subject: string
  body: string
  bodyHtml: string
  attachments: File[]
}

declare global {
  interface Window {
    api: {
      db: {
        getAccounts: () => Promise<Account[]>
        addAccount: (account: Omit<Account, 'id' | 'createdAt'>) => Promise<Account>
        updateAccount: (account: Account) => Promise<void>
        deleteAccount: (accountId: string) => Promise<void>
        getFolders: (accountId: string) => Promise<Folder[]>
        getEmails: (folderId: string, limit?: number, offset?: number) => Promise<Email[]>
        getEmailById: (emailId: string) => Promise<Email | null>
        updateEmail: (email: Email) => Promise<void>
        getFilters: (accountId: string) => Promise<Filter[]>
        addFilter: (filter: Omit<Filter, 'id'>) => Promise<Filter>
        updateFilter: (filter: Filter) => Promise<void>
        deleteFilter: (filterId: string) => Promise<void>
      }
      imap: {
        connect: (account: Account) => Promise<{ success: boolean; error?: string }>
        syncEmails: (accountId: string, folderId: string) => Promise<{ success: boolean; emails?: Email[]; error?: string }>
        fetchEmailBody: (accountId: string, uid: number) => Promise<{ success: boolean; body?: string; error?: string }>
        deleteEmail: (accountId: string, uid: number) => Promise<{ success: boolean; error?: string }>
        moveEmail: (accountId: string, uid: number, destFolder: string) => Promise<{ success: boolean; error?: string }>
        setFlags: (accountId: string, uid: number, flags: string[]) => Promise<{ success: boolean; error?: string }>
      }
      smtp: {
        sendEmail: (account: Account, email: any) => Promise<{ success: boolean; error?: string }>
      }
      search: {
        indexEmails: (emails: Email[]) => Promise<{ success: boolean; error?: string }>
        search: (query: string, accountId?: string) => Promise<{ success: boolean; results?: Email[]; error?: string }>
      }
      dialog: {
        showMessage: (options: any) => Promise<{ response: number }>
      }
    }
  }
}
