import { useState } from 'react'
import { useAppStore } from '../stores/appStore'
import { X, Paperclip, Send, Save } from 'lucide-react'

export default function ComposeModal() {
  const { currentAccount, setIsComposeOpen, setError } = useAppStore()

  const [to, setTo] = useState('')
  const [cc, setCc] = useState('')
  const [bcc, setBcc] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [showCcBcc, setShowCcBcc] = useState(false)

  const handleSend = async () => {
    if (!currentAccount || !to.trim()) {
      setError('Please enter a recipient')
      return
    }

    try {
      setIsSending(true)
      const emailData = {
        to: to.split(',').map(e => e.trim()).filter(Boolean),
        cc: cc.split(',').map(e => e.trim()).filter(Boolean),
        bcc: bcc.split(',').map(e => e.trim()).filter(Boolean),
        subject,
        body,
        bodyHtml: body.replace(/\n/g, '<br>')
      }

      const result = await window.api.smtp.sendEmail(currentAccount, emailData)
      if (result.success) {
        setIsComposeOpen(false)
      } else {
        setError(result.error || 'Failed to send email')
      }
    } catch (error: any) {
      setError(error.message)
    } finally {
      setIsSending(false)
    }
  }

  const handleClose = () => {
    setIsComposeOpen(false)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">New Message</h2>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <label className="w-12 text-sm font-medium text-slate-600">To:</label>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <button
              type="button"
              onClick={() => setShowCcBcc(!showCcBcc)}
              className="text-sm text-primary hover:underline"
            >
              Cc/Bcc
            </button>
          </div>

          {showCcBcc && (
            <>
              <div className="flex items-center gap-2">
                <label className="w-12 text-sm font-medium text-slate-600">Cc:</label>
                <input
                  type="text"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  placeholder="cc@example.com"
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="w-12 text-sm font-medium text-slate-600">Bcc:</label>
                <input
                  type="text"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  placeholder="bcc@example.com"
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
            </>
          )}

          <div className="flex items-center gap-2">
            <label className="w-12 text-sm font-medium text-slate-600">Sub:</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex-1 px-4 pb-4">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            className="w-full h-64 px-3 py-2 border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
          <button
            type="button"
            className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Paperclip className="w-4 h-4" />
            Attach
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending || !to.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              {isSending ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
