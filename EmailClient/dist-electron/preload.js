"use strict";
const electron = require("electron");
const api = {
  db: {
    getAccounts: () => electron.ipcRenderer.invoke("db:getAccounts"),
    addAccount: (account) => electron.ipcRenderer.invoke("db:addAccount", account),
    updateAccount: (account) => electron.ipcRenderer.invoke("db:updateAccount", account),
    deleteAccount: (accountId) => electron.ipcRenderer.invoke("db:deleteAccount", accountId),
    getFolders: (accountId) => electron.ipcRenderer.invoke("db:getFolders", accountId),
    getEmails: (folderId, limit, offset) => electron.ipcRenderer.invoke("db:getEmails", folderId, limit, offset),
    getEmailById: (emailId) => electron.ipcRenderer.invoke("db:getEmailById", emailId),
    updateEmail: (email) => electron.ipcRenderer.invoke("db:updateEmail", email),
    getFilters: (accountId) => electron.ipcRenderer.invoke("db:getFilters", accountId),
    addFilter: (filter) => electron.ipcRenderer.invoke("db:addFilter", filter),
    updateFilter: (filter) => electron.ipcRenderer.invoke("db:updateFilter", filter),
    deleteFilter: (filterId) => electron.ipcRenderer.invoke("db:deleteFilter", filterId)
  },
  imap: {
    connect: (account) => electron.ipcRenderer.invoke("imap:connect", account),
    syncEmails: (accountId, folderId) => electron.ipcRenderer.invoke("imap:syncEmails", accountId, folderId),
    fetchEmailBody: (accountId, uid) => electron.ipcRenderer.invoke("imap:fetchEmailBody", accountId, uid),
    deleteEmail: (accountId, uid) => electron.ipcRenderer.invoke("imap:deleteEmail", accountId, uid),
    moveEmail: (accountId, uid, destFolder) => electron.ipcRenderer.invoke("imap:moveEmail", accountId, uid, destFolder),
    setFlags: (accountId, uid, flags) => electron.ipcRenderer.invoke("imap:setFlags", accountId, uid, flags)
  },
  smtp: {
    sendEmail: (account, email) => electron.ipcRenderer.invoke("smtp:sendEmail", account, email)
  },
  search: {
    indexEmails: (emails) => electron.ipcRenderer.invoke("search:indexEmails", emails),
    search: (query, accountId) => electron.ipcRenderer.invoke("search:searchEmails", query, accountId)
  },
  dialog: {
    showMessage: (options) => electron.ipcRenderer.invoke("dialog:showMessage", options)
  }
};
electron.contextBridge.exposeInMainWorld("api", api);
