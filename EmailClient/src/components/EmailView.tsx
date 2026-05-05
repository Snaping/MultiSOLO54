import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import {
  Reply,
  ReplyAll,
  Forward,
  Trash2,
  Star,
  StarOff,
  Printer,
  MoreVertical,
  Paperclip,
  Download
} from 'lucide-react'
import { useState } from 'react'

export default function EmailView() {
  const {
    selectedEmail,
    currentAccount,
    updateEmailInList,
    removeEmailFromList,
    setIsComposeOpen
  } = useAppStore()

  const [showActions, setShowActions] = useState(false)

  if (!selectedEmail) {
    return (
      <div className="flex-1 bg-white flex items-center justify-center">
        <div className="text-center text-slate-500">
          <p className="text-lg mb-2">No email selected</p>
          <p className="text-sm">Select an email to view its contents</p>
        </div>
      </div>
    )
  }

  const handleReply = () => {
    useAppStore.getState().setIsComposeOpen(true)
  }

  const handleDelete = async () => {
    if (!selectedEmail || !currentAccount) return
    try {
      await window.api.imap.deleteEmail(currentAccount.id, selectedEmail.uid)
      removeEmailFromList(selectedEmail.id)
    } catch (error) {
      console.error('Delete error:', error)
    }
  }

  const handleToggleFlag = async () => {
    if (!selectedEmail || !currentAccount) return
    try {
      const newFlagged = selectedEmail.isFlagged === 1 ? 0 : 1
      const flags = newFlagged === 1 ? ['\\Flagged'] : ['\\Unflagged']
      await window.api.imap.setFlags(currentAccount.id, selectedEmail.uid, flags)
      updateEmailInList({ ...selectedEmail, isFlagged: newFlagged })
    } catch (error) {
      console.error('Flag error:', error)
    }
  }

  const handleMarkAsRead = async () => {
    if (!selectedEmail || !currentAccount) return
    try {
      await window.api.imap.setFlags(currentAccount.id, selectedEmail.uid, ['\\Seen'])
      updateEmailInList({ ...selectedEmail, isRead: 1 })
    } catch (error) {
      console.error('Mark as read error:', error)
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

  return (
    <div className="flex-1 bg-white flex flex-col overflow-hidden">
      <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800 truncate flex-1">
          {selectedEmail.subject || '(No subject)'}
        </h2>

        <div className="flex items-center gap-1">
          <button
            onClick={handleToggleFlag}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            title={selectedEmail.isFlagged === 1 ? 'Unflag' : 'Flag'}
          >
            {selectedEmail.isFlagged === 1 ? (
              <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
            ) : (
              <StarOff className="w-5 h-5 text-slate-400" />
            )}
          </button>

          <button
            onClick={handleDelete}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            title="Delete"
          >
            <Trash2 className="w-5 h-5 text-slate-400" />
          </button>

          <button
            onClick={() => setShowActions(!showActions)}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          >
            <MoreVertical className="w-5 h-5 text-slate-400" />
          </button>
        </div>
      </div>

      <div className="border-b border-slate-200 px-4 py-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-semibold">
              {extractName(selectedEmail.from).charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-medium text-slate-800">
                {extractName(selectedEmail.from)}
              </div>
              <div className="text-sm text-slate-500">
                {extractEmailAddress(selectedEmail.from)}
              </div>
            </div>
          </div>
          <div className="text-sm text-slate-500">
            {format(new Date(selectedEmail.date), 'PPpp')}
          </div>
        </div>

        <div className="mt-3 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="font-medium">To:</span>
            <span>{selectedEmail.to}</span>
          </div>
          {selectedEmail.cc && (
            <div className="flex items-center gap-2 text-slate-600 mt-1">
              <span className="font-medium">Cc:</span>
              <span>{selectedEmail.cc}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div
          className="email-body prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{
            __html: selectedEmail.bodyHtml || selectedEmail.body || ''
          }}
        />

        {selectedEmail.hasAttachments === 1 && (
          <div className="mt-4 pt-4 border-t border-slate-200">
            <div className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
              <Paperclip className="w-4 h-4" />
              Attachments
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="bg-slate-100 rounded-lg px-3 py-2 text-sm text-slate-700 flex items-center gap-2">
                <Paperclip className="w-4 h-4" />
                attachment.pdf
                <Download className="w-4 h-4 cursor-pointer hover:text-primary" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 px-4 py-3 flex items-center gap-2">
        <button
          onClick={handleReply}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
        >
          <Reply className="w-4 h-4" />
          Reply
        </button>
        <button
          onClick={handleReply}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
        >
          <ReplyAll className="w-4 h-4" />
          Reply All
        </button>
        <button
          onClick={handleReply}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
        >
          <Forward className="w-4 h-4" />
          Forward
        </button>
      </div>
    </div>
  )
}
