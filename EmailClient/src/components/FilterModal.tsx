import { useState, useEffect } from 'react'
import { useAppStore } from '../stores/appStore'
import { X, Plus, Trash2, Edit2, Check, AlertCircle } from 'lucide-react'
import { Filter, FilterCondition, FilterAction } from '../types'

export default function FilterModal() {
  const {
    currentAccount,
    filters,
    setFilters,
    setIsFilterOpen,
    setError
  } = useAppStore()

  const [showAddForm, setShowAddForm] = useState(false)
  const [editingFilter, setEditingFilter] = useState<Filter | null>(null)

  const [filterName, setFilterName] = useState('')
  const [conditions, setConditions] = useState<FilterCondition[]>([])
  const [actions, setActions] = useState<FilterAction[]>([])

  useEffect(() => {
    if (currentAccount) {
      loadFilters()
    }
  }, [currentAccount])

  const loadFilters = async () => {
    if (!currentAccount) return
    try {
      const filtersList = await window.api.db.getFilters(currentAccount.id)
      setFilters(filtersList.map((f: any) => ({
        ...f,
        conditions: typeof f.conditions === 'string' ? JSON.parse(f.conditions) : f.conditions,
        actions: typeof f.actions === 'string' ? JSON.parse(f.actions) : f.actions
      })))
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleClose = () => {
    setIsFilterOpen(false)
  }

  const handleAddFilter = () => {
    setEditingFilter(null)
    setFilterName('')
    setConditions([{ field: 'from', operator: 'contains', value: '' }])
    setActions([{ type: 'markAsRead', value: '' }])
    setShowAddForm(true)
  }

  const handleEdit = (filter: Filter) => {
    setEditingFilter(filter)
    setFilterName(filter.name)
    setConditions(filter.conditions)
    setActions(filter.actions)
    setShowAddForm(true)
  }

  const handleDelete = async (filterId: string) => {
    try {
      await window.api.db.deleteFilter(filterId)
      await loadFilters()
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleSave = async () => {
    if (!currentAccount || !filterName.trim() || conditions.length === 0) return

    try {
      const filterData = {
        accountId: currentAccount.id,
        name: filterName,
        conditions,
        actions,
        isEnabled: true,
        order: filters.length
      }

      if (editingFilter) {
        await window.api.db.updateFilter({
          ...editingFilter,
          ...filterData
        } as any)
      } else {
        await window.api.db.addFilter(filterData as any)
      }

      await loadFilters()
      setShowAddForm(false)
      setEditingFilter(null)
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleCancel = () => {
    setShowAddForm(false)
    setEditingFilter(null)
  }

  const addCondition = () => {
    setConditions([...conditions, { field: 'from', operator: 'contains', value: '' }])
  }

  const updateCondition = (index: number, field: keyof FilterCondition, value: string) => {
    const newConditions = [...conditions]
    newConditions[index] = { ...newConditions[index], [field]: value }
    setConditions(newConditions)
  }

  const removeCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index))
  }

  const addAction = () => {
    setActions([...actions, { type: 'markAsRead', value: '' }])
  }

  const updateAction = (index: number, field: keyof FilterAction, value: string) => {
    const newActions = [...actions]
    newActions[index] = { ...newActions[index], [field]: value }
    setActions(newActions)
  }

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index))
  }

  const fields = [
    { value: 'from', label: 'From' },
    { value: 'to', label: 'To' },
    { value: 'cc', label: 'CC' },
    { value: 'subject', label: 'Subject' },
    { value: 'body', label: 'Body' },
    { value: 'date', label: 'Date' },
    { value: 'hasAttachment', label: 'Has Attachment' }
  ]

  const operators = [
    { value: 'contains', label: 'Contains' },
    { value: 'equals', label: 'Equals' },
    { value: 'startsWith', label: 'Starts With' },
    { value: 'endsWith', label: 'Ends With' },
    { value: 'greaterThan', label: 'Greater Than' },
    { value: 'lessThan', label: 'Less Than' }
  ]

  const actionTypes = [
    { value: 'moveTo', label: 'Move To Folder' },
    { value: 'markAsRead', label: 'Mark As Read' },
    { value: 'flag', label: 'Flag' },
    { value: 'delete', label: 'Delete' }
  ]

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">Email Filters</h2>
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
                <h3 className="text-lg font-medium text-slate-800">Active Filters</h3>
                <button
                  onClick={handleAddFilter}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Filter
                </button>
              </div>

              {filters.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No filters configured</p>
                  <p className="text-sm mt-2">Create filters to automatically organize your emails</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filters.map(filter => (
                    <div
                      key={filter.id}
                      className="bg-slate-50 rounded-lg p-4 flex items-start justify-between"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-slate-800">{filter.name}</div>
                        <div className="text-sm text-slate-500 mt-1">
                          {filter.conditions.length} condition(s), {filter.actions.length} action(s)
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                          {filter.conditions.slice(0, 2).map((c, i) => (
                            <span key={i} className="text-xs bg-slate-200 px-2 py-1 rounded">
                              {c.field} {c.operator} "{c.value}"
                            </span>
                          ))}
                          {filter.conditions.length > 2 && (
                            <span className="text-xs text-slate-400">
                              +{filter.conditions.length - 2} more
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(filter)}
                          className="p-2 hover:bg-slate-200 rounded-lg transition-colors"
                        >
                          <Edit2 className="w-4 h-4 text-slate-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(filter.id)}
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
                {editingFilter ? 'Edit Filter' : 'Create Filter'}
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Filter Name
                  </label>
                  <input
                    type="text"
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    placeholder="My Filter"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">
                      Conditions
                    </label>
                    <button
                      type="button"
                      onClick={addCondition}
                      className="text-sm text-primary hover:underline"
                    >
                      + Add Condition
                    </button>
                  </div>

                  <div className="space-y-2">
                    {conditions.map((condition, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <select
                          value={condition.field}
                          onChange={(e) => updateCondition(index, 'field', e.target.value)}
                          className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          {fields.map(field => (
                            <option key={field.value} value={field.value}>
                              {field.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={condition.operator}
                          onChange={(e) => updateCondition(index, 'operator', e.target.value)}
                          className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          {operators.map(op => (
                            <option key={op.value} value={op.value}>
                              {op.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={condition.value}
                          onChange={(e) => updateCondition(index, 'value', e.target.value)}
                          placeholder="Value"
                          className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        {conditions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeCondition(index)}
                            className="p-2 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-slate-700">
                      Actions
                    </label>
                    <button
                      type="button"
                      onClick={addAction}
                      className="text-sm text-primary hover:underline"
                    >
                      + Add Action
                    </button>
                  </div>

                  <div className="space-y-2">
                    {actions.map((action, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <select
                          value={action.type}
                          onChange={(e) => updateAction(index, 'type', e.target.value)}
                          className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          {actionTypes.map(type => (
                            <option key={type.value} value={type.value}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={action.value}
                          onChange={(e) => updateAction(index, 'value', e.target.value)}
                          placeholder="Value (folder name, etc.)"
                          className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        {actions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeAction(index)}
                            className="p-2 hover:bg-red-100 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <div className="flex-1" />
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!filterName.trim() || conditions.length === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    {editingFilter ? 'Update' : 'Create'} Filter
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
