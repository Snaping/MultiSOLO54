import { useEffect } from 'react'
import { useAppStore } from './stores/appStore'
import Sidebar from './components/Sidebar'
import EmailList from './components/EmailList'
import EmailView from './components/EmailView'
import Toolbar from './components/Toolbar'
import ComposeModal from './components/ComposeModal'
import SettingsModal from './components/SettingsModal'
import FilterModal from './components/FilterModal'
import WelcomeScreen from './components/WelcomeScreen'
import { Mail, Settings, Filter, Search } from 'lucide-react'

function App() {
  const {
    accounts,
    currentAccount,
    folders,
    currentFolder,
    emails,
    selectedEmail,
    isComposeOpen,
    isSettingsOpen,
    isFilterOpen,
    setAccounts,
    setCurrentAccount,
    setFolders,
    setCurrentFolder,
    setEmails,
    setIsLoading,
    setError
  } = useAppStore()

  useEffect(() => {
    loadAccounts()
  }, [])

  useEffect(() => {
    if (currentAccount) {
      loadFolders()
    }
  }, [currentAccount])

  useEffect(() => {
    if (currentFolder) {
      loadEmails()
    }
  }, [currentFolder])

  const loadAccounts = async () => {
    try {
      setIsLoading(true)
      const accountsList = await window.api.db.getAccounts()
      setAccounts(accountsList)

      if (accountsList.length > 0) {
        const defaultAccount = accountsList.find(a => a.isDefault) || accountsList[0]
        setCurrentAccount(defaultAccount)
      }
    } catch (error: any) {
      setError(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const loadFolders = async () => {
    if (!currentAccount) return
    try {
      const foldersList = await window.api.db.getFolders(currentAccount.id)
      setFolders(foldersList)

      if (foldersList.length > 0 && !currentFolder) {
        const inbox = foldersList.find(f => f.type === 'inbox') || foldersList[0]
        setCurrentFolder(inbox)
      }
    } catch (error: any) {
      setError(error.message)
    }
  }

  const loadEmails = async () => {
    if (!currentFolder) return
    try {
      setIsLoading(true)
      const emailsList = await window.api.db.getEmails(currentFolder.id, 100, 0)
      setEmails(emailsList)
    } catch (error: any) {
      setError(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSyncEmails = async () => {
    if (!currentAccount || !currentFolder) return
    try {
      setIsLoading(true)
      const result = await window.api.imap.syncEmails(currentAccount.id, currentFolder.id)
      if (result.success) {
        await loadEmails()
        const allEmails = await window.api.db.getEmails(currentFolder.id, 100, 0)
        await window.api.search.indexEmails(allEmails)
      } else {
        setError(result.error || 'Failed to sync emails')
      }
    } catch (error: any) {
      setError(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Toolbar onSync={handleSyncEmails} />

        <div className="flex-1 flex overflow-hidden">
          {accounts.length === 0 ? (
            <WelcomeScreen onAddAccount={() => useAppStore.getState().setIsSettingsOpen(true)} />
          ) : (
            <>
              <EmailList />
              <EmailView />
            </>
          )}
        </div>
      </div>

      {isComposeOpen && <ComposeModal />}
      {isSettingsOpen && <SettingsModal />}
      {isFilterOpen && <FilterModal />}
    </div>
  )
}

export default App
