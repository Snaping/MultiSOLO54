import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import {
  ChevronRight,
  ChevronDown,
  Folder,
  Inbox,
  Send,
  FileText,
  Trash2,
  Star,
  Plus,
  Settings,
  MoreHorizontal,
  Mail,
  Filter
} from 'lucide-react'
import { useState } from 'react'
import { Account, Folder as FolderType } from '../types'

export default function Sidebar() {
  const {
    accounts,
    currentAccount,
    folders,
    currentFolder,
    searchQuery,
    setCurrentAccount,
    setCurrentFolder,
    setFolders,
    setIsSettingsOpen,
    setIsFilterOpen
  } = useAppStore()

  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({})
  const [showAccountMenu, setShowAccountMenu] = useState(false)

  const toggleAccount = (accountId: string) => {
    setExpandedAccounts(prev => ({ ...prev, [accountId]: !prev[accountId] }))
  }

  const handleAccountSelect = (account: Account) => {
    setCurrentAccount(account)
    setShowAccountMenu(false)
  }

  const folderIcons: Record<string, any> = {
    inbox: Inbox,
    sent: Send,
    drafts: FileText,
    trash: Trash2,
    custom: Folder
  }

  const handleFolderSelect = (folder: FolderType) => {
    setCurrentFolder(folder)
  }

  const getFolderIcon = (type: string) => {
    return folderIcons[type] || Folder
  }

  return (
    <div className="w-64 bg-sidebar-bg text-sidebar-text flex flex-col h-full">
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Mail className="w-6 h-6" />
          MailVault
        </h1>
      </div>

      <div className="p-4 border-b border-slate-700">
        <button
          onClick={() => setShowAccountMenu(!showAccountMenu)}
          className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-700 transition-colors"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-semibold">
              {currentAccount?.name?.charAt(0).toUpperCase() || 'M'}
            </div>
            <div className="text-left">
              <div className="font-medium text-sm">{currentAccount?.name || 'No Account'}</div>
              <div className="text-xs text-slate-400">{currentAccount?.email || 'Add an account'}</div>
            </div>
          </div>
          <ChevronDown className="w-4 h-4" />
        </button>

        {showAccountMenu && accounts.length > 0 && (
          <div className="mt-2 bg-slate-700 rounded-lg overflow-hidden">
            {accounts.map(account => (
              <button
                key={account.id}
                onClick={() => handleAccountSelect(account)}
                className={`w-full flex items-center gap-2 p-2 hover:bg-slate-600 transition-colors ${
                  currentAccount?.id === account.id ? 'bg-slate-600' : ''
                }`}
              >
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-xs font-semibold">
                  {account.name.charAt(0).toUpperCase()}
                </div>
                <div className="text-left text-sm">
                  <div>{account.name}</div>
                  <div className="text-xs text-slate-400">{account.email}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="mb-4">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-700 transition-colors text-sm"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>

        <div className="text-xs font-semibold text-slate-400 uppercase mb-2 px-2">
          Folders
        </div>

        {folders.map(folder => {
          const Icon = getFolderIcon(folder.type)
          return (
            <button
              key={folder.id}
              onClick={() => handleFolderSelect(folder)}
              className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors mb-1 ${
                currentFolder?.id === folder.id
                  ? 'bg-primary text-white'
                  : 'hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="flex-1 text-left text-sm">{folder.name}</span>
              {folder.unreadCount > 0 && (
                <span className="bg-primary text-white text-xs px-2 py-0.5 rounded-full">
                  {folder.unreadCount}
                </span>
              )}
            </button>
          )
        })}

        <div className="text-xs font-semibold text-slate-400 uppercase mb-2 px-2 mt-6">
          Filters
        </div>

        <button
          onClick={() => setIsFilterOpen(true)}
          className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-700 transition-colors text-sm"
        >
          <Filter className="w-4 h-4" />
          Manage Filters
        </button>
      </div>
    </div>
  )
}
