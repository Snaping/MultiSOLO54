import { useState, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'
import { X, Plus, Trash2, Edit2, Check, Server, User, Lock, Globe } from 'lucide-react'
import { Account } from '../types'

export default function SettingsModal() {
  const {
    accounts,
    setAccounts,
    setCurrentAccount,
    setIsSettingsOpen,
    setError
  } = useAppStore()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    imapHost: '',
    imapPort: 993,
    smtpHost: '',
    smtpPort: 465,
    username: '',
    password: '',
    useSSL: true
  })

  useEffect(() => {
    if (editingAccount) {
      setFormData({
        name: editingAccount.name,
        email: editingAccount.email,
        imapHost: editingAccount.imapHost,
        imapPort: editingAccount.imapPort,
        smtpHost: editingAccount.smtpHost,
        smtpPort: editingAccount.smtpPort,
        username: editingAccount.username,
        password: editingAccount.password,
        useSSL: editingAccount.useSSL
      })
      setShowAddForm(true)
    }
  }, [editingAccount])

  const handleClose = () => {
    setIsSettingsOpen(false)
  }

  const handleAddAccount = () => {
    setEditingAccount(null)
    setFormData({
      name: '',
      email: '',
      imapHost: '',
      imapPort: 993,
      smtpHost: '',
      smtpPort: 465,
      username: '',
      password: '',
      useSSL: true
    })
    setShowAddForm(true)
    setTestResult(null)
  }

  const handleEdit = (account: Account) => {
    setEditingAccount(account)
  }

  const handleDelete = async (accountId: string) => {
    try {
      await window.api.db.deleteAccount(accountId)
      const accountsList = await window.api.db.getAccounts()
      setAccounts(accountsList)
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleTestConnection = async () => {
    try {
      setIsTesting(true)
      setTestResult(null)

      const accountData = {
        ...formData,
        isDefault: accounts.length === 0
      }

      const result = await window.api.imap.connect(accountData as any)
      if (result.success) {
        setTestResult({ success: true, message: 'Connection successful!' })
      } else {
        setTestResult({ success: false, message: result.error || 'Connection failed' })
      }
    } catch (error: any) {
      setTestResult({ success: false, message: error.message })
    } finally {
      setIsTesting(false)
    }
  }

  const handleSave = async () => {
    try {
      if (editingAccount) {
        await window.api.db.updateAccount({
          ...editingAccount,
          ...formData
        })
      } else {
        const newAccount = await window.api.db.addAccount({
          ...formData,
          isDefault: accounts.length === 0
        })

        const result = await window.api.imap.connect(newAccount)
        if (!result.success) {
          setError(result.error || 'Failed to connect to email server')
          return
        }
      }

      const accountsList = await window.api.db.getAccounts()
      setAccounts(accountsList)
      setShowAddForm(false)
      setEditingAccount(null)
      setTestResult(null)
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleCancel = () => {
    setShowAddForm(false)
    setEditingAccount(null)
    setTestResult(null)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">Settings</h2>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!showAddForm ? (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-slate-800">Email Accounts</h3>
                <button
                  onClick={handleAddAccount}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Account
                </button>
              </div>

              {accounts.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <p>No email accounts configured</p>
                  <p className="text-sm mt-2">Add an account to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {accounts.map(account => (
                    <div
                      key={account.id}
                      className="bg-slate-50 rounded-lg p-4 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{account.name}</div>
                        <div className="text-sm text-slate-500">{account.email}</div>
                        <div className="text-xs text-slate-400 mt-1">
                          IMAP: {account.imapHost}:{account.imapPort} | SMTP: {account.smtpHost}:{account.smtpPort}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(account)}
                          className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4 text-slate-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(account.id)}
                          className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <h3 className="text-lg font-medium text-slate-800 mb-4">
                {editingAccount ? 'Edit Account' : 'Add Email Account'}
              </h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Account Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="My Email"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="your@email.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      <Server className="w-4 h-4 inline mr-1" />
                      IMAP Host
                    </label>
                    <input
                      type="text"
                      value={formData.imapHost}
                      onChange={(e) => setFormData({ ...formData, imapHost: e.target.value })}
                      placeholder="imap.example.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      IMAP Port
                    </label>
                    <input
                      type="number"
                      value={formData.imapPort}
                      onChange={(e) => setFormData({ ...formData, imapPort: parseInt(e.target.value) })}
                      placeholder="993"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      <Server className="w-4 h-4 inline mr-1" />
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      value={formData.smtpHost}
                      onChange={(e) => setFormData({ ...formData, smtpHost: e.target.value })}
                      placeholder="smtp.example.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      value={formData.smtpPort}
                      onChange={(e) => setFormData({ ...formData, smtpPort: parseInt(e.target.value) })}
                      placeholder="465"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      <User className="w-4 h-4 inline mr-1" />
                      Username
                    </label>
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="your@email.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      <Lock className="w-4 h-4 inline mr-1" />
                      Password
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="useSSL"
                    checked={formData.useSSL}
                    onChange={(e) => setFormData({ ...formData, useSSL: e.target.checked })}
                    className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary"
                  />
                  <label htmlFor="useSSL" className="text-sm text-slate-700">
                    Use SSL/TLS
                  </label>
                </div>

                {testResult && (
                  <div className={`p-3 rounded-lg ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {testResult.message}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={isTesting || !formData.imapHost || !formData.username || !formData.password}
                    className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50"
                  >
                    {isTesting ? 'Testing...' : 'Test Connection'}
                  </button>
                  <div className="flex-1" />
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!formData.name || !formData.email || !formData.imapHost || !formData.smtpHost}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    {editingAccount ? 'Update' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
