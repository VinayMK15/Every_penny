import { useState, useEffect } from 'react'
import { getCategoryIcon } from '../utils/icons.jsx'
import { http } from '../services/http.js'
import { formatAmount, formatDate, getCurrencySymbol } from '../utils/format.js'
import { useAuth } from '../auth/useAuth.js'
import { Button, Card, Input, Select, Modal } from '../components/ui'

export default function BudgetsRecurring() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('budget')
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  // Data State
  const [categories, setCategories] = useState([])
  const [overallLimit, setOverallLimit] = useState('')
  const [overallUsage, setOverallUsage] = useState(0)
  const [categoryLimits, setCategoryLimits] = useState({})
  const [categoryUsages, setCategoryUsages] = useState({})
  const [recurringExpenses, setRecurringExpenses] = useState([])

  // UI State
  const [loading, setLoading] = useState(false)
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [showCategorySelectModal, setShowCategorySelectModal] = useState(false) // New state
  const [editingBudgetCategory, setEditingBudgetCategory] = useState(null) // null = overall, or categoryId
  const [tempLimit, setTempLimit] = useState('')

  const [showRecurringModal, setShowRecurringModal] = useState(false)
  const [editingRecurring, setEditingRecurring] = useState(null)
  const [recurringForm, setRecurringForm] = useState({
    name: '',
    amount: '',
    frequency: 'month',
    interval: 1,
    startDate: new Date().toISOString().split('T')[0],
    endDateType: 'date',
    endDate: '',
    endCount: 12
  })
  const [formErrors, setFormErrors] = useState({})

  const [showDeleteModal, setShowDeleteModal] = useState(null) // ID of item to delete

  // Load Data
  useEffect(() => {
    loadCategories()
    loadRecurring()
    // Auto-process due bills silently on load
    http.post('/api/recurring/run').then(loadRecurring).catch(console.error)
  }, [])

  useEffect(() => {
    loadBudgetData()
  }, [month])

  const loadCategories = async () => {
    try {
      const r = await http.get('/api/categories')
      setCategories(r.data)
      const initialLimits = {}
      r.data.forEach(cat => initialLimits[cat._id] = '')
      setCategoryLimits(prev => ({ ...initialLimits, ...prev }))
    } catch (e) { console.error(e) }
  }

  const loadRecurring = async () => {
    try {
      const r = await http.get('/api/recurring')
      setRecurringExpenses(r.data)
    } catch (e) { console.error(e) }
  }

  const loadBudgetData = async () => {
    setLoading(true)
    try {
      const r = await http.get(`/api/budgets/${month}`)
      setOverallLimit(String(r.data.overallLimit || ''))
      setOverallUsage(r.data.overallUsage || 0)

      const limits = {}
      const usages = {}
      if (r.data.perCategory) {
        r.data.perCategory.forEach(item => {
          limits[item.category] = String(item.limit || '')
          usages[item.category] = item.usage || 0
        })
      }
      setCategoryLimits(prev => ({ ...prev, ...limits }))
      setCategoryUsages(usages)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  // --- Budget Handling ---

  const openBudgetModal = (categoryId = null) => {
    setEditingBudgetCategory(categoryId)
    setTempLimit(categoryId ? categoryLimits[categoryId] : overallLimit)
    setShowBudgetModal(true)
  }

  const saveBudgetLimit = async () => {
    // Construct new state
    const newOverall = editingBudgetCategory === null ? tempLimit : overallLimit
    const newCategoryLimits = { ...categoryLimits }
    if (editingBudgetCategory) {
      newCategoryLimits[editingBudgetCategory] = tempLimit
    }

    // Prepare payload
    const perCategory = Object.entries(newCategoryLimits)
      .filter(([, limit]) => limit && Number(limit) > 0)
      .map(([catId, lim]) => ({ category: catId, limit: Number(lim) }))

    try {
      await http.put(`/api/budgets/${month}`, {
        overallLimit: Number(newOverall || 0),
        perCategory
      })

      // Update local state
      setOverallLimit(newOverall)
      setCategoryLimits(newCategoryLimits)
      setShowBudgetModal(false)
      loadBudgetData() // Reload to ensure sync
    } catch (e) {
      alert('Failed to save budget')
    }
  }

  const getProgressColor = (usage, limit) => {
    if (!limit || Number(limit) <= 0) return 'var(--success)'
    const pct = (usage / limit) * 100
    if (pct >= 100) return 'var(--danger)'
    if (pct >= 80) return 'var(--warning)'
    return 'var(--success)'
  }

  // --- Recurring Handling ---

  const openRecurringModal = (expense = null) => {
    if (expense) {
      setEditingRecurring(expense)

      // Calculate derived fields
      let endDate = expense.endDate
      if (!endDate && !expense.endCount) {
        const d = new Date()
        d.setMonth(d.getMonth() + 1)
        endDate = d.toISOString().split('T')[0]
      }

      setRecurringForm({
        name: expense.name,
        amount: String(expense.amount),
        frequency: expense.frequency || 'month',
        interval: expense.interval || 1,
        startDate: expense.startDate ? expense.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
        endDateType: expense.endDate ? 'date' : 'count',
        endDate: endDate ? endDate.split('T')[0] : '',
        endCount: expense.endCount || 12
      })
    } else {
      setEditingRecurring(null)
      // Defaults
      const today = new Date()
      const nextMonth = new Date(today)
      nextMonth.setMonth(today.getMonth() + 1)

      setRecurringForm({
        name: '',
        amount: '',
        frequency: 'month',
        interval: 1,
        startDate: today.toISOString().split('T')[0],
        endDateType: 'date',
        endDate: nextMonth.toISOString().split('T')[0],
        endCount: 12
      })
    }
    setFormErrors({})
    setShowRecurringModal(true)
  }

  const validateRecurring = () => {
    const errors = {}
    if (!recurringForm.name.trim()) errors.name = "Name is required"
    if (!recurringForm.amount || Number(recurringForm.amount) <= 0) errors.amount = "Valid amount required"
    if (!recurringForm.startDate) errors.startDate = "Start date required"
    if (recurringForm.endDateType === 'date' && !recurringForm.endDate) errors.endDate = "End date required"
    return errors
  }

  const saveRecurring = async () => {
    const errors = validateRecurring()
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    const payload = {
      name: recurringForm.name,
      amount: Number(recurringForm.amount),
      frequencyUnit: recurringForm.frequency,
      frequencyValue: recurringForm.interval,
      startDate: recurringForm.startDate,
      endDate: recurringForm.endDateType === 'date' ? recurringForm.endDate : undefined,
      endAfterTimes: recurringForm.endDateType === 'count' ? recurringForm.endCount : undefined
    }

    try {
      if (editingRecurring) {
        const r = await http.put(`/api/recurring/${editingRecurring._id}`, payload)
        setRecurringExpenses(prev => prev.map(e => e._id === editingRecurring._id ? r.data : e))
      } else {
        const r = await http.post('/api/recurring', payload)
        setRecurringExpenses(prev => [r.data, ...prev])
      }
      setShowRecurringModal(false)
    } catch (e) {
      console.error(e)
      alert(e.response?.data?.error || 'Failed to save recurring expense')
    }
  }

  const deleteRecurring = async () => {
    if (!showDeleteModal) return
    try {
      await http.delete(`/api/recurring/${showDeleteModal}`)
      setRecurringExpenses(prev => prev.filter(e => e._id !== showDeleteModal))
      setShowDeleteModal(null)
    } catch (e) {
      alert('Failed to delete')
    }
  }

  const processRecurring = async () => {
    setLoading(true)
    try {
      await http.post('/api/recurring/run')
      await loadRecurring()
      await loadBudgetData()
      alert('Processed recurring bills')
    } catch (e) {
      console.error(e)
      alert('Failed to process recurring bills')
    } finally {
      setLoading(false)
    }
  }

  // --- Render Helpers ---



  return (
    <div style={{ paddingBottom: 40 }}>
      {/* Header & Tabs */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, marginBottom: 40, position: 'relative' }}>

        {/* Title */}
        <h2 style={{
          margin: 0,
          fontSize: '2.5rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.025em'
        }}>
          Financial Planning
        </h2>

        {/* Tab Switcher */}
        <div style={{
          display: 'flex',
          gap: 4,
          borderBottom: '1px solid var(--border-default)',
          width: '100%',
          justifyContent: 'center',
          marginBottom: 32,
          position: 'relative'
        }}>
          {['budget', 'recurring'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '12px 32px',
                fontSize: '1rem',
                fontWeight: 600,
                color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                position: 'relative',
                transition: 'color 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                textTransform: 'capitalize'
              }}
            >
              {tab === 'budget' ? 'Monthly Budgets' : 'Recurring Bills'}
              {activeTab === tab && (
                <div style={{
                  position: 'absolute',
                  bottom: -1,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: 'var(--primary)',
                  borderRadius: '3px 3px 0 0',
                  animation: 'fadeIn 0.2s'
                }} />
              )}
            </button>
          ))}
        </div>

        {/* Controls Layer */}
        <div style={{ position: 'absolute', right: 0, top: 10, display: 'flex', gap: 12 }}>
          {activeTab === 'budget' && (
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                padding: '8px 16px',
                borderRadius: 8,
                fontSize: '0.9rem',
                outline: 'none',
                cursor: 'pointer'
              }}
            />
          )}
        </div>
      </div>

      {/* --- BUDGET VIEW --- */}
      {activeTab === 'budget' && (
        <div style={{ display: 'grid', gap: 24, animation: 'fadeIn 0.3s' }}>
          {/* Overall Summary */}
          <Card className="card-glass card-hover" style={{ borderLeft: '4px solid var(--primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Total Monthly Budget</h3>
                <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)' }}>
                  {overallLimit ? 'Limit Set' : 'No Limit Set'}
                </p>
              </div>
              <Button onClick={() => openBudgetModal(null)} variant="outline">
                {overallLimit ? 'Edit Limit' : 'Set Limit'}
              </Button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: 8 }}>
              <span>Spent: <strong>{formatAmount(overallUsage, user?.currency)}</strong></span>
              <span>Limit: <strong>{overallLimit ? formatAmount(overallLimit, user?.currency) : '∞'}</strong></span>
            </div>

            <div style={{ height: 12, background: 'var(--bg)', borderRadius: 6, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                width: overallLimit ? `${Math.min((overallUsage / Number(overallLimit)) * 100, 100)}%` : '0%',
                background: getProgressColor(overallUsage, overallLimit),
                transition: 'width 0.5s ease'
              }} />
            </div>
          </Card>

          {/* Categories Grid */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Category Budgets</h3>
            <Button onClick={() => setShowCategorySelectModal(true)} variant="primary">
              + Add Category Budget
            </Button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {categories.filter(cat => categoryLimits[cat._id] && Number(categoryLimits[cat._id]) > 0).map(cat => {
              const limit = categoryLimits[cat._id]
              const usage = categoryUsages[cat._id] || 0
              const pct = limit > 0 ? (usage / limit) * 100 : 0
              const progressColor = getProgressColor(usage, limit)
              const isOver = pct > 100

              return (
                <Card key={cat._id} className="card-glass card-hover" style={{ border: isOver ? '1px solid var(--danger)' : '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{
                        width: 48, height: 48,
                        background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
                        borderRadius: 16,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--primary)',
                        border: '1px solid rgba(255,255,255,0.1)'
                      }}>
                        {getCategoryIcon(cat.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{cat.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{cat.type}</div>
                      </div>
                    </div>
                    <Button variant="ghost" style={{ padding: 8, borderRadius: '50%' }} onClick={() => openBudgetModal(cat._id)}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                    </Button>
                  </div>

                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
                      <div>
                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Spent: </span>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem', color: isOver ? 'var(--danger)' : 'var(--text-primary)' }}>
                          {formatAmount(usage, user?.currency)}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        of {limit ? formatAmount(limit, user?.currency) : 'Unset'}
                      </span>
                    </div>

                    <div style={{
                      height: 12,
                      background: 'var(--bg-elevated)',
                      borderRadius: 99,
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.05)'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${Math.min(pct, 100)}%`,
                        background: `linear-gradient(90deg, ${progressColor}, ${progressColor}88)`,
                        borderRadius: 99,
                        transition: 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: `0 0 10px ${progressColor}44`
                      }} />
                    </div>
                    {isOver && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: 6, fontWeight: 500 }}>
                        ⚠️ Exceeded by {formatAmount(usage - limit, user?.currency)}
                      </div>
                    )}
                  </div>
                </Card>
              )
            })}

            {/* Show "No budgets set" message if empty */}
            {categories.filter(cat => categoryLimits[cat._id] && Number(categoryLimits[cat._id]) > 0).length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
                <p>No category budgets set for this month.</p>
                <Button variant="outline" onClick={() => setShowCategorySelectModal(true)}>Start Budgeting</Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- RECURRING VIEW --- */}
      {activeTab === 'recurring' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ margin: 0 }}>Planned Payments</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <Button onClick={processRecurring} variant="outline" disabled={loading}>
                {loading ? 'Processing...' : 'Check Due Bills'}
              </Button>
              <Button onClick={() => openRecurringModal(null)} variant="primary">
                + Add Bill
              </Button>
            </div>
          </div>

          <Card className="card-glass" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '16px 24px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Name</th>
                    <th style={{ padding: '16px 24px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Frequency</th>
                    <th style={{ padding: '16px 24px', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Start Date</th>
                    <th style={{ padding: '16px 24px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Amount</th>
                    <th style={{ padding: '16px 24px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {recurringExpenses.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ padding: '60px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                        <div style={{ fontSize: '3rem', marginBottom: 16, opacity: 0.5 }}>📅</div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 500 }}>No recurring bills setup yet</div>
                        <div style={{ fontSize: '0.9rem', marginTop: 4 }}>Add your subscriptons and bills to track them easily.</div>
                      </td>
                    </tr>
                  ) : (
                    recurringExpenses.map(item => (
                      <tr key={item._id} style={{ borderBottom: '1px solid var(--border-subtle)', transition: 'background 0.2s' }} className="table-row-hover">
                        <td style={{ padding: '16px 24px', fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</td>
                        <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                          <span style={{ background: 'var(--bg-elevated)', padding: '4px 10px', borderRadius: 99, fontSize: '0.85rem' }}>
                            Every {item.interval} {item.frequency}(s)
                          </span>
                        </td>
                        <td style={{ padding: '16px 24px', color: 'var(--text-secondary)' }}>
                          {formatDate(item.startDate)}
                        </td>
                        <td style={{ padding: '16px 24px', textAlign: 'right', fontWeight: 600, fontSize: '1.05rem' }}>
                          {formatAmount(item.amount, user?.currency)}
                        </td>
                        <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                          <Button variant="ghost" style={{ padding: 8, marginRight: 8, borderRadius: '50%' }} onClick={() => openRecurringModal(item)}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                          </Button>
                          <Button variant="ghost" style={{ padding: 8, borderRadius: '50%', color: 'var(--danger)' }} onClick={() => setShowDeleteModal(item._id)}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* --- MODALS --- */}

      {/* Budget Limit Modal */}
      {showBudgetModal && (
        <Modal
          title={editingBudgetCategory ? 'Set Category Limit' : 'Set Total Budget'}
          onClose={() => setShowBudgetModal(false)}
          maxWidth={400}
        >
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            {editingBudgetCategory ? 'Define how much you plan to spend in this category.' : 'Set an overall cap for your monthly spending.'}
          </p>
          <Input
            label="Budget Limit"
            type="number"
            placeholder="0.00"
            value={tempLimit}
            onChange={(e) => setTempLimit(e.target.value)}
            startAdornment={getCurrencySymbol(user?.currency)}
            autoFocus
          />
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
            <Button variant="secondary" onClick={() => setShowBudgetModal(false)}>Cancel</Button>
            <Button onClick={saveBudgetLimit}>Save Limit</Button>
          </div>
        </Modal>
      )}

      {/* NEW: Select Category Modal */}
      {showCategorySelectModal && (
        <Modal
          title="Select Category"
          onClose={() => setShowCategorySelectModal(false)}
          maxWidth={400}
        >
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Choose a category to start tracking its budget.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Select
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  openBudgetModal(e.target.value)
                  setShowCategorySelectModal(false)
                }
              }}
            >
              <option value="">-- Choose Category --</option>
              {categories
                .filter(cat => !categoryLimits[cat._id] || Number(categoryLimits[cat._id]) <= 0)
                .map(cat => (
                  <option key={cat._id} value={cat._id}>{cat.name}</option>
                ))}
            </Select>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              * Only categories without active budgets are shown.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
            <Button variant="secondary" onClick={() => setShowCategorySelectModal(false)}>Cancel</Button>
          </div>
        </Modal>
      )}

      {/* Recurring Expense Modal */}
      {showRecurringModal && (
        <Modal
          title={editingRecurring ? 'Edit Bill' : 'Add Recurring Bill'}
          onClose={() => setShowRecurringModal(false)}
          maxWidth={500}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label="Name"
              value={recurringForm.name}
              onChange={(e) => setRecurringForm(prev => ({ ...prev, name: e.target.value }))}
              error={formErrors.name}
            />
            <Input
              label="Amount"
              type="number"
              value={recurringForm.amount}
              onChange={(e) => setRecurringForm(prev => ({ ...prev, amount: e.target.value }))}
              error={formErrors.amount}
              startAdornment={getCurrencySymbol(user?.currency)}
            />

            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <Input
                  label="Repeat Every"
                  type="number"
                  value={recurringForm.interval}
                  onChange={(e) => setRecurringForm(prev => ({ ...prev, interval: e.target.value }))}
                />
              </div>
              <div style={{ flex: 2 }}>
                <Select
                  label="Frequency"
                  value={recurringForm.frequency}
                  onChange={(e) => setRecurringForm(prev => ({ ...prev, frequency: e.target.value }))}
                >
                  <option value="day">Day(s)</option>
                  <option value="week">Week(s)</option>
                  <option value="month">Month(s)</option>
                  <option value="year">Year(s)</option>
                </Select>
              </div>
            </div>

            <Input
              label="Start Date"
              type="date"
              value={recurringForm.startDate}
              onChange={(e) => setRecurringForm(prev => ({ ...prev, startDate: e.target.value }))}
              error={formErrors.startDate}
            />

            <div>
              <label style={{ display: 'block', marginBottom: 8, fontSize: '0.875rem', fontWeight: 500 }}>End Condition</label>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <Button
                  variant={recurringForm.endDateType === 'date' ? 'primary' : 'outline'}
                  onClick={() => setRecurringForm(prev => ({ ...prev, endDateType: 'date' }))}
                  style={{ flex: 1, padding: 8 }}
                >
                  End Date
                </Button>
                <Button
                  variant={recurringForm.endDateType === 'count' ? 'primary' : 'outline'}
                  onClick={() => setRecurringForm(prev => ({ ...prev, endDateType: 'count' }))}
                  style={{ flex: 1, padding: 8 }}

                >
                  After # Times
                </Button>
              </div>

              {recurringForm.endDateType === 'date' ? (
                <Input
                  type="date"
                  value={recurringForm.endDate}
                  onChange={(e) => setRecurringForm(prev => ({ ...prev, endDate: e.target.value }))}
                  error={formErrors.endDate}
                />
              ) : (
                <Input
                  type="number"
                  label="Number of occurrences"
                  value={recurringForm.endCount}
                  onChange={(e) => setRecurringForm(prev => ({ ...prev, endCount: e.target.value }))}
                />
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
            <Button variant="secondary" onClick={() => setShowRecurringModal(false)}>Cancel</Button>
            <Button onClick={saveRecurring}>Save Bill</Button>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation */}
      {showDeleteModal && (
        <Modal
          title="Confirm Delete"
          onClose={() => setShowDeleteModal(null)}
          maxWidth={400}
        >
          <p>Are you sure you want to remove this recurring payment?</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
            <Button variant="secondary" onClick={() => setShowDeleteModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={deleteRecurring}>Delete</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}


