import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import { Star, Paperclip, CheckSquare, Square } from 'lucide-react'
import { useState } from 'react'
import { Email } from '../types'

export default function EmailList() {
  const {
    emails,
    searchResults,
    searchQuery,
    selectedEmails,
    selectedEmail,
    setSelectedEmail,
    toggleEmailSelection,
    setSelectedEmails,
    currentFolder
  } = useAppStore()

  const [selectAll, setSelectAll] = useState(false)

  const displayEmails = searchQuery.trim() ? searchResults : emails

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedEmails([])
    } else {
      setSelectedEmails(displayEmails.map(e => e.id))
    }
    setSelectAll(!selectAll)
  }

  const handleEmailClick = (email: Email) => {
    setSelectedEmail(email)
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      const now = new Date()
      const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))

      if (diffDays === 0) {
        return format(date, 'HH:mm')
      } else if (diffDays === 1) {
        return 'Yesterday'
      } else if (diffDays < 7) {
        return format(date, 'EEE')
      } else {
        return format(date, 'MMM d')
      }
    } catch {
      return ''
    }
  }

  const extractEmailAddress = (from: string) => {
    const match = from.match(/<(.+)>/)
    return match ? match[1] : from
  }

  const extractName = (from: string) => {
    const match = from.match(/(.+)\s*<.+>/)
    return match ? match[1].trim() : extractEmailAddress(from)
  }

  if (displayEmails.length === 0) {
    return (
      <div className="w-96 border-r border-slate-200 bg-white flex items-center justify-center">
        <div className="text-center text-slate-500">
          <p className="text-lg mb-2">No emails</p>
          <p className="text-sm">
            {searchQuery.trim()
              ? 'No results found for your search'
              : `No emails in ${currentFolder?.name || 'this folder'}`
            }
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-96 border-r border-slate-200 bg-white flex flex-col">
      <div className="p-3 border-b border-slate-200 flex items-center gap-2">
        <button
          onClick={handleSelectAll}
          className="p-1 hover:bg-slate-100 rounded transition-colors"
        >
          {selectAll ? (
            <CheckSquare className="w-5 h-5 text-primary" />
          ) : (
            <Square className="w-5 h-5 text-slate-400" />
          )}
        </button>
        <span className="text-sm text-slate-600">
          {selectedEmails.length > 0 ? `${selectedEmails.length} selected` : 'Select all'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {displayEmails.map(email => {
          const isSelected = selectedEmail?.id === email.id
          const isChecked = selectedEmails.includes(email.id)

          return (
            <div
              key={email.id}
              onClick={() => handleEmailClick(email)}
              className={`p-3 border-b border-slate-100 cursor-pointer transition-colors ${
                isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
              } ${!email.isRead ? 'bg-white' : 'bg-slate-50'}`}
            >
              <div className="flex items-start gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleEmailSelection(email.id)
                  }}
                  className="mt-1 p-1 hover:bg-slate-200 rounded transition-colors"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-primary" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm truncate ${!email.isRead ? 'font-semibold' : 'text-slate-700'}`}>
                      {extractName(email.from)}
                    </span>
                    <span className="text-xs text-slate-500 ml-2">
                      {formatDate(email.date)}
                    </span>
                  </div>

                  <div className={`text-sm truncate mb-1 ${!email.isRead ? 'font-medium text-slate-800' : 'text-slate-600'}`}>
                    {email.subject || '(No subject)'}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="truncate flex-1">
                      {email.body?.substring(0, 50) || ''}...
                    </span>
                    {email.hasAttachments === 1 && (
                      <Paperclip className="w-3 h-3 text-slate-400 flex-shrink-0" />
                    )}
                    {email.isFlagged === 1 && (
                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
