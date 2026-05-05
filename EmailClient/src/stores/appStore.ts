import { create } from 'zustand'
import { Account, Folder, Email, Filter } from '../types'

interface AppState {
  accounts: Account[]
  currentAccount: Account | null
  folders: Folder[]
  currentFolder: Folder | null
  emails: Email[]
  selectedEmail: Email | null
  selectedEmails: string[]
  filters: Filter[]
  searchQuery: string
  searchResults: Email[]
  isLoading: boolean
  error: string | null
  isComposeOpen: boolean
  isSettingsOpen: boolean
  isFilterOpen: boolean

  setAccounts: (accounts: Account[]) => void
  setCurrentAccount: (account: Account | null) => void
  setFolders: (folders: Folder[]) => void
  setCurrentFolder: (folder: Folder | null) => void
  setEmails: (emails: Email[]) => void
  addEmails: (emails: Email[]) => void
  setSelectedEmail: (email: Email | null) => void
  setSelectedEmails: (ids: string[]) => void
  toggleEmailSelection: (id: string) => void
  setFilters: (filters: Filter[]) => void
  setSearchQuery: (query: string) => void
  setSearchResults: (results: Email[]) => void
  setIsLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setIsComposeOpen: (open: boolean) => void
  setIsSettingsOpen: (open: boolean) => void
  setIsFilterOpen: (open: boolean) => void
  updateEmailInList: (email: Email) => void
  removeEmailFromList: (emailId: string) => void
  reset: () => void
}

const initialState = {
  accounts: [],
  currentAccount: null,
  folders: [],
  currentFolder: null,
  emails: [],
  selectedEmail: null,
  selectedEmails: [],
  filters: [],
  searchQuery: '',
  searchResults: [],
  isLoading: false,
  error: null,
  isComposeOpen: false,
  isSettingsOpen: false,
  isFilterOpen: false
}

export const useAppStore = create<AppState>((set) => ({
  ...initialState,

  setAccounts: (accounts) => set({ accounts }),

  setCurrentAccount: (account) => set({ currentAccount: account }),

  setFolders: (folders) => set({ folders }),

  setCurrentFolder: (folder) => set({ currentFolder: folder }),

  setEmails: (emails) => set({ emails }),

  addEmails: (newEmails) => set((state) => ({
    emails: [...state.emails, ...newEmails]
  })),

  setSelectedEmail: (email) => set({ selectedEmail: email }),

  setSelectedEmails: (ids) => set({ selectedEmails: ids }),

  toggleEmailSelection: (id) => set((state) => ({
    selectedEmails: state.selectedEmails.includes(id)
      ? state.selectedEmails.filter(eId => eId !== id)
      : [...state.selectedEmails, id]
  })),

  setFilters: (filters) => set({ filters }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  setSearchResults: (results) => set({ searchResults: results }),

  setIsLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  setIsComposeOpen: (open) => set({ isComposeOpen: open }),

  setIsSettingsOpen: (open) => set({ isSettingsOpen: open }),

  setIsFilterOpen: (open) => set({ isFilterOpen: open }),

  updateEmailInList: (email) => set((state) => ({
    emails: state.emails.map(e => e.id === email.id ? email : e),
    selectedEmail: state.selectedEmail?.id === email.id ? email : state.selectedEmail
  })),

  removeEmailFromList: (emailId) => set((state) => ({
    emails: state.emails.filter(e => e.id !== emailId),
    selectedEmail: state.selectedEmail?.id === emailId ? null : state.selectedEmail,
    selectedEmails: state.selectedEmails.filter(id => id !== emailId)
  })),

  reset: () => set(initialState)
}))
