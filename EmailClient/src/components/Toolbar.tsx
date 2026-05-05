import { useAppStore } from '../stores/appStore'
import { format } from 'date-fns'
import { Search } from 'lucide-react'
import { useState, useEffect } from 'react'

interface ToolbarProps {
  onSync: () => void
}

export default function Toolbar({ onSync }: ToolbarProps) {
  const {
    searchQuery,
    setSearchQuery,
    setSearchResults,
    currentAccount,
    isLoading
  } = useAppStore()

  const [localQuery, setLocalQuery] = useState(searchQuery)

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      setSearchQuery(localQuery)
      if (localQuery.trim()) {
        performSearch(localQuery)
      } else {
        setSearchResults([])
      }
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [localQuery])

  const performSearch = async (query: string) => {
    try {
      const result = await window.api.search.search(query, currentAccount?.id)
      if (result.success && result.results) {
        setSearchResults(result.results)
      }
    } catch (error) {
      console.error('Search error:', error)
    }
  }

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-4">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search emails..."
          value={localQuery}
          onChange={(e) => setLocalQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm"
        />
      </div>

      <div className="flex items-center gap-2 text-sm text-slate-500">
        {isLoading && (
          <span className="flex items-center gap-2">
            <span className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></span>
            Syncing...
          </span>
        )}
      </div>
    </div>
  )
}
