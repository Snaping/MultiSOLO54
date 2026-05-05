import { useAppStore } from '../stores/appStore'
import { Mail, Plus, Settings } from 'lucide-react'

interface WelcomeScreenProps {
  onAddAccount: () => void
}

export default function WelcomeScreen({ onAddAccount }: WelcomeScreenProps) {
  return (
    <div className="flex-1 bg-slate-50 flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 mx-auto mb-6 bg-primary rounded-2xl flex items-center justify-center">
          <Mail className="w-10 h-10 text-white" />
        </div>

        <h2 className="text-2xl font-bold text-slate-800 mb-2">
          Welcome to MailVault
        </h2>

        <p className="text-slate-500 mb-8">
          Your secure, full-featured desktop email client with IMAP/SMTP support,
          local caching, full-text search, and advanced filtering.
        </p>

        <div className="space-y-4">
          <button
            onClick={onAddAccount}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            Add Your First Account
          </button>

          <button
            onClick={() => useAppStore.getState().setIsSettingsOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
          >
            <Settings className="w-5 h-5" />
            Open Settings
          </button>
        </div>

        <div className="mt-12 grid grid-cols-3 gap-6 text-left">
          <div className="p-4">
            <div className="w-10 h-10 mb-3 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">IMAP/SMTP</h3>
            <p className="text-sm text-slate-500">Connect to any email provider</p>
          </div>

          <div className="p-4">
            <div className="w-10 h-10 mb-3 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Full-text Search</h3>
            <p className="text-sm text-slate-500">Find any email instantly</p>
          </div>

          <div className="p-4">
            <div className="w-10 h-10 mb-3 bg-purple-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">Filters</h3>
            <p className="text-sm text-slate-500">Auto-organize your mail</p>
          </div>
        </div>
      </div>
    </div>
  )
}
