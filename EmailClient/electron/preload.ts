import { contextBridge, ipcRenderer } from 'electron'

const api = {
  db: {
    getAccounts: () => ipcRenderer.invoke('db:getAccounts'),
    addAccount: (account: any) => ipcRenderer.invoke('db:addAccount', account),
    updateAccount: (account: any) => ipcRenderer.invoke('db:updateAccount', account),
    deleteAccount: (accountId: string) => ipcRenderer.invoke('db:deleteAccount', accountId),
    getFolders: (accountId: string) => ipcRenderer.invoke('db:getFolders', accountId),
    getEmails: (folderId: string, limit?: number, offset?: number) =>
      ipcRenderer.invoke('db:getEmails', folderId, limit, offset),
    getEmailById: (emailId: string) => ipcRenderer.invoke('db:getEmailById', emailId),
    updateEmail: (email: any) => ipcRenderer.invoke('db:updateEmail', email),
    getFilters: (accountId: string) => ipcRenderer.invoke('db:getFilters', accountId),
    addFilter: (filter: any) => ipcRenderer.invoke('db:addFilter', filter),
    updateFilter: (filter: any) => ipcRenderer.invoke('db:updateFilter', filter),
    deleteFilter: (filterId: string) => ipcRenderer.invoke('db:deleteFilter', filterId)
  },
  imap: {
    connect: (account: any) => ipcRenderer.invoke('imap:connect', account),
    syncEmails: (accountId: string, folderId: string) =>
      ipcRenderer.invoke('imap:syncEmails', accountId, folderId),
    fetchEmailBody: (accountId: string, uid: number) =>
      ipcRenderer.invoke('imap:fetchEmailBody', accountId, uid),
    deleteEmail: (accountId: string, uid: number) =>
      ipcRenderer.invoke('imap:deleteEmail', accountId, uid),
    moveEmail: (accountId: string, uid: number, destFolder: string) =>
      ipcRenderer.invoke('imap:moveEmail', accountId, uid, destFolder),
    setFlags: (accountId: string, uid: number, flags: string[]) =>
      ipcRenderer.invoke('imap:setFlags', accountId, uid, flags)
  },
  smtp: {
    sendEmail: (account: any, email: any) => ipcRenderer.invoke('smtp:sendEmail', account, email)
  },
  search: {
    indexEmails: (emails: any[]) => ipcRenderer.invoke('search:indexEmails', emails),
    search: (query: string, accountId?: string) =>
      ipcRenderer.invoke('search:searchEmails', query, accountId)
  },
  dialog: {
    showMessage: (options: any) => ipcRenderer.invoke('dialog:showMessage', options)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type ApiType = typeof api
