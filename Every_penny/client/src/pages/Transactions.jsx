import { useState, useEffect, useMemo, useRef } from 'react';
import { getCategoryIcon } from '../utils/icons.jsx';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth.js';
import { formatAmount, formatDate, getCurrencySymbol } from '../utils/format.js';
import { useTransactions } from '../hooks/useTransactions.js';
import { useCategories } from '../hooks/useCategories.js';
import { Button } from '../components/ui';
import { Card } from '../components/ui';
import { Input } from '../components/ui';
import { Select } from '../components/ui';
import { Modal } from '../components/ui';
import TransactionCard from '../components/ui/TransactionCard.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import AnimatedCounter from '../components/ui/AnimatedCounter.jsx';

export default function Transactions() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const categoryFromUrl = searchParams.get('category') || ''
  const searchFromUrl = searchParams.get('search') || ''

  // Use custom hooks for state management
  const {
    items,
    total,
    loading,
    error,
    query,
    setQuery,
    loadTransactions,
    deleteTransaction,
    updateTransaction,
    createTransaction
  } = useTransactions({
    search: searchFromUrl,
    category: categoryFromUrl
  })

  // Calculate totals for the current view
  const { filteredIncome, filteredExpense } = useMemo(() => {
    return items.reduce((acc, t) => {
      if (t.type === 'Income') acc.filteredIncome += t.amount;
      else acc.filteredExpense += t.amount;
      return acc;
    }, { filteredIncome: 0, filteredExpense: 0 });
  }, [items]);

  const { categories } = useCategories()

  const [message, setMessage] = useState('')
  const [toast, setToast] = useState({ show: false, text: '', action: null })

  // UI State
  const [showFilters, setShowFilters] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState(null)
  const [showExportDialog, setShowExportDialog] = useState(false)

  // Filter State (Local)
  const [filters, setFilters] = useState({
    search: query.search || '',
    category: query.category || '',
    type: query.type || '',
    startDate: query.startDate || '',
    endDate: query.endDate || ''
  })

  // Sync filters with query on mount (or if URL params change externally)
  useEffect(() => {
    setFilters({
      search: query.search || '',
      category: query.category || '',
      type: query.type || '',
      startDate: query.startDate || '',
      endDate: query.endDate || ''
    })
  }, [query.search, query.category, query.type, query.startDate, query.endDate]) // Only sync if these specific fields change in query (e.g. from URL)

  // Debounced Search Effect
  useEffect(() => {
    const handler = setTimeout(() => {
      setQuery(prev => ({
        ...prev,
        search: filters.search,
        page: 1
      }))
    }, 500) // 500ms delay

    return () => clearTimeout(handler)
  }, [filters.search])

  const handleApplyFilters = () => {
    setQuery(prev => ({
      ...prev,
      ...filters,
      page: 1 // Reset to first page on filter change
    }))
  }

  const handleClearFilters = () => {
    const defaultFilters = {
      search: '',
      category: '',
      type: '',
      startDate: '',
      endDate: ''
    }
    setFilters(defaultFilters)
    setQuery(prev => ({
      ...prev,
      ...defaultFilters,
      page: 1,
      limit: 10,
      sortBy: 'date',
      order: 'desc'
    }))
  }

  // Edit form
  const [editForm, setEditForm] = useState({ amount: '', date: '', type: 'Expense', category: '', note: '' })

  const [lastDeleted, setLastDeleted] = useState(null)

  const del = async (id, skipConfirm = false) => {
    if (!skipConfirm) {
      const transaction = await deleteTransaction(id, false)
      setSelectedTransaction(transaction)
      setShowDeleteConfirm(true)
      return
    }

    try {
      const transactionToDelete = items.find(t => t._id === id)
      const result = await deleteTransaction(id, true)
      if (result.success) {
        setLastDeleted(transactionToDelete)
        setToast({
          show: true,
          text: 'Transaction deleted',
          action: () => undoDelete(transactionToDelete)
        })
        setTimeout(() => setToast({ show: false, text: '', action: null }), 5000)
      } else {
        setMessage(result.error)
        setTimeout(() => setMessage(''), 6000)
      }
    } catch (error) {
      const msg = error.response?.data?.error || error.message || 'Failed to delete transaction'
      setMessage(msg)
      setTimeout(() => setMessage(''), 6000)
    }
  }

  const undoDelete = async (transaction) => {
    if (!transaction) return

    try {
      // Create a new transaction with the deleted transaction's data
      const { _id, createdAt, updatedAt, __v, user, ...dataToRestore } = transaction
      // Ensure category and paymentMethod are IDs if they are objects
      const payload = {
        ...dataToRestore,
        category: typeof dataToRestore.category === 'object' ? dataToRestore.category?._id : dataToRestore.category,
        paymentMethod: typeof dataToRestore.paymentMethod === 'object' ? dataToRestore.paymentMethod?._id : dataToRestore.paymentMethod
      }

      const result = await createTransaction(payload)

      if (result.success) {
        setToast({ show: false, text: '', action: null })
        setLastDeleted(null)
        setMessage('Transaction restored')
        setTimeout(() => setMessage(''), 3000)
      } else {
        setMessage(result.error || 'Failed to restore transaction')
      }
    } catch (error) {
      const msg = error.response?.data?.error || error.message || 'Failed to undo'
      setMessage(msg)
      setTimeout(() => setMessage(''), 6000)
    }
  }

  const startEdit = (t) => {
    setSelectedTransaction(t)
    setEditForm({
      amount: String(t.amount),
      date: new Date(t.date).toISOString().slice(0, 10),
      type: t.type,
      category: t.category?._id || '',
      note: t.note || ''
    })
    setShowEditModal(true)
  }

  const saveEdit = async () => {
    if (!selectedTransaction) return
    const amount = Number(editForm.amount)
    const selectedDate = new Date(editForm.date)
    const today = new Date()
    today.setHours(23, 59, 59, 999)

    if (amount <= 0) {
      setMessage('Amount must be greater than 0')
      setTimeout(() => setMessage(''), 3000)
      return
    }

    if (selectedDate > today) {
      setMessage('Cannot update transactions to future dates')
      setTimeout(() => setMessage(''), 3000)
      return
    }

    const payload = { ...editForm, amount }
    try {
      const result = await updateTransaction(selectedTransaction._id, payload)
      if (result.success) {
        setShowEditModal(false)
        setSelectedTransaction(null)
        loadTransactions()
      } else {
        setMessage(result.error)
        setTimeout(() => setMessage(''), 6000)
      }
    } catch (error) {
      const msg = error.response?.data?.error || error.message || 'Failed to update transaction'
      setMessage(msg)
      setTimeout(() => setMessage(''), 6000)
    }
  }

  const handleExport = async (filtered = false) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setMessage('Authentication required for export');
        return;
      }

      let queryString = `token = ${token} `; // Pass token if needed, or rely on cookie if used. 
      // Note: Typically direct window.open calls might not send Auth headers unless using cookies. 
      // Since we use Bearer token, we might need to handle this differently or assume the backend accepts token in query for export.
      // Let's assume we construct query params and user confirms.

      const params = new URLSearchParams();
      if (filtered) {
        if (query.search) params.append('search', query.search);
        if (query.category) params.append('category', query.category);
        if (query.type) params.append('type', query.type);
        if (query.startDate) params.append('startDate', query.startDate);
        if (query.endDate) params.append('endDate', query.endDate);
      }

      // We need to fetch the blob manually to send the auth header
      const response = await fetch(`/ api / transactions /export?${params.toString()} `, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token} `
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Export failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transactions.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setShowExportDialog(false)
    } catch (err) {
      console.error(err);
      const msg = err.message || 'Failed to export transactions'
      setMessage(msg)
      setTimeout(() => setMessage(''), 5000)
    }
  }

  const fileInputRef = useRef(null)

  const handleImportFile = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/transactions/import', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const data = await res.json()
      if (res.ok) {
        setToast({ show: true, text: `Successfully imported ${data.count} transactions!` })
        loadTransactions()
      } else {
        setMessage(data.error || 'Import failed')
        setTimeout(() => setMessage(''), 5000)
      }
    } catch (err) {
      console.error(err);
      setMessage('Failed to upload file')
      setTimeout(() => setMessage(''), 5000)
    }
    // Reset input
    e.target.value = ''
  }


  const getCategoryEmoji = (categoryName) => {
    const icons = {
      'Food': '🍔', 'Transport': '🚗', 'Shopping': '🛒', 'Entertainment': '🎬',
      'Bills': '📄', 'Health': '💊', 'Education': '📚', 'Other': '📌'
    }
    return icons[categoryName] || '📌'
  }

  const CategoryIcon = ({ name }) => {
    return getCategoryIcon(name, { width: 20, height: 20, strokeWidth: 2 })
  }

  const totalPages = Math.ceil(total / query.limit)

  /**
   * Handle ESC key press to close modals
   */
  /**
   * Handle ESC key press to close filters
   */
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === 'Escape') {
        if (showFilters) {
          setShowFilters(false)
        }
      }
    }

    document.addEventListener('keydown', handleEscKey)
    return () => {
      document.removeEventListener('keydown', handleEscKey)
    }
  }, [showFilters])

  return (
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      {/* 1. Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32, position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0 }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".xlsx"
            style={{ display: 'none' }}
          />
          <Button
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>}
          >
            Import
          </Button>
        </div>
        <h2 style={{
          margin: 0,
          fontSize: '2.5rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.025em'
        }}>
          Transaction History
        </h2>
        <div style={{ position: 'absolute', right: 0 }}>
          <Button
            variant="outline"
            onClick={() => setShowExportDialog(true)}
            icon={<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>}
          >
            Export
          </Button>
        </div>
      </div>

      {/* 2. Filter-Specific Summary Cards */}
      <div className="grid-2" style={{ marginBottom: 24, gap: 24 }}>
        <StatCard
          title="Filtered Income"
          value={<AnimatedCounter value={filteredIncome} prefix={getCurrencySymbol(user?.currency)} decimals={2} />}
          color="success"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>}
        />
        <StatCard
          title="Filtered Expense"
          value={<AnimatedCounter value={filteredExpense} prefix={getCurrencySymbol(user?.currency)} decimals={2} />}
          color="danger"
          icon={<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline><polyline points="17 18 23 18 23 12"></polyline></svg>}
        />
      </div>

      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: 20,
          right: 20,
          background: '#10b981',
          color: 'white',
          padding: '12px 16px',
          borderRadius: 8,
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <span>{toast.text}</span>
          {toast.action && (
            <Button
              variant="ghost"
              onClick={toast.action}
              style={{ color: 'white', padding: '4px 8px' }}
            >
              Undo
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => setToast({ show: false, text: '', action: null })}
            style={{ color: 'white', padding: '4px 8px' }}
          >
            ×
          </Button>
        </div>
      )}

      {/* Error Message */}
      {(error || message) && (
        <Card style={{
          marginBottom: 20,
          border: '1px solid #f59e0b',
          color: '#f59e0b'
        }}>
          {error || message}
        </Card>
      )}

      {/* Glass Filters */}
      <div style={{
        marginBottom: 24,
        background: 'rgba(255,255,255,0.03)',
        backdropFilter: 'blur(10px)',
        borderRadius: 16,
        border: '1px solid rgba(255,255,255,0.1)',
        padding: 20
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: showFilters ? 20 : 0 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Filters & Search</h3>
            <div style={{ background: 'var(--bg-elevated)', padding: '4px 12px', borderRadius: 20, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {total} Records
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={() => setShowFilters(!showFilters)}
            icon={
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
              </svg>
            }
          >
            {showFilters ? 'Hide' : 'Expand'}
          </Button>
        </div>

        {showFilters && (
          <div style={{ animation: 'slideIn 0.2s ease-out' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
              marginBottom: 20
            }}>
              <Input
                label="Search"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Search transactions..."
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
              />

              <Select
                label="Category"
                value={filters.category}
                onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value }))}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {getCategoryEmoji(c.name)} {c.name}
                  </option>
                ))}
              </Select>

              <Select
                label="Type"
                value={filters.type}
                onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
              >
                <option value="">All Types</option>
                <option value="Income">Income</option>
                <option value="Expense">Expense</option>
              </Select>

              <Input
                label="Start Date"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
              />

              <Input
                label="End Date"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
              />
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
              <Button onClick={handleApplyFilters}>Apply Filters</Button>
              <Button
                variant="secondary"
                onClick={handleClearFilters}
              >
                Clear All
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Loading Indicator */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div className="spinner"></div> {/* Assuming spinner class exists or just text */}
          <div style={{ marginTop: 16, color: 'var(--text-secondary)' }}>Loading transactions...</div>
        </div>
      ) : (
        <>
          {/* Transactions Table */}
          {items.length > 0 && (
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                      <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Date</th>
                      <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Category</th>
                      <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Description</th>
                      <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Type</th>
                      <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Amount</th>
                      <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((t, index) => {
                      const isIncome = t.type === 'Income'
                      return (
                        <tr
                          key={t._id}
                          style={{
                            borderBottom: '1px solid var(--border-subtle)',
                            background: 'transparent',
                            transition: 'background 0.2s',
                            cursor: 'default'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-elevated)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '16px 24px', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                            {formatDate(t.date)}
                          </td>
                          <td style={{ padding: '16px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <div style={{
                                background: 'var(--bg-elevated)',
                                padding: 8,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-primary)'
                              }}>
                                <CategoryIcon name={t.category?.name} />
                              </div>
                              <span style={{ fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500 }}>
                                {t.category?.name || 'Uncategorized'}
                              </span>
                            </div>
                          </td>
                          <td style={{ padding: '16px 24px', fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                            {t.note || '-'}
                          </td>
                          <td style={{ padding: '16px 24px' }}>
                            <span style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              background: isIncome ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                              color: isIncome ? 'var(--success)' : 'var(--danger)'
                            }}>
                              {t.type}
                            </span>
                          </td>
                          <td style={{ padding: '16px 24px', textAlign: 'right', fontWeight: 600, color: isIncome ? 'var(--success)' : 'var(--danger)' }}>
                            {isIncome ? '+' : '-'} {formatAmount(t.amount, user?.currency)}
                          </td>
                          <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                              <Button
                                variant="ghost"
                                style={{ padding: 6, width: 32, height: 32 }}
                                onClick={() => startEdit(t)}
                                title="Edit"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                </svg>
                              </Button>
                              <Button
                                variant="danger"
                                style={{ padding: 6, width: 32, height: 32, background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)' }}
                                onClick={() => del(t._id)}
                                title="Delete"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="3 6 5 6 21 6"></polyline>
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                </svg>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {items.length === 0 && !loading && (
            <div
              className="card-glass"
              style={{
                textAlign: 'center',
                padding: 'var(--space-10)',
                animation: 'fadeIn 0.5s var(--transition-base)'
              }}
            >
              <div style={{
                fontSize: '4rem',
                marginBottom: 'var(--space-4)',
                animation: 'pulse 2s infinite'
              }}>💳</div>
              <h3 style={{
                margin: '0 0 var(--space-2) 0',
                fontSize: '1.5rem',
                background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}>No Transactions Found</h3>
              <p style={{
                margin: '0 0 var(--space-6) 0',
                color: 'var(--text-secondary)',
                fontSize: '1rem'
              }}>Try adjusting your filters or add a new transaction</p>
              <button
                className="btn btn-primary"
                style={{ padding: '12px 24px' }}
                onClick={() => navigate('/app')}
              >
                Add Transaction
              </button>
            </div>
          )}


          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              marginTop: 20
            }}>
              <Button
                variant="outline"
                onClick={() => setQuery(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                disabled={query.page === 1}
              >
                Previous
              </Button>

              <div style={{ padding: '0 12px' }}>
                Page {query.page} of {totalPages}
              </div>

              <Button
                variant="outline"
                onClick={() => setQuery(prev => ({ ...prev, page: Math.min(totalPages, prev.page + 1) }))}
                disabled={query.page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )
      }

      {/* Export Dialog */}
      {showExportDialog && (
        <Modal title="Export Transactions" onClose={() => setShowExportDialog(false)} maxWidth={400}>
          <p style={{ marginTop: 0, marginBottom: 20 }}>Choose export option:</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Button onClick={() => handleExport(false)}>Export All</Button>
            <Button variant="outline" onClick={() => handleExport(true)}>
              Export Filtered
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowExportDialog(false)}
            >
              Cancel
            </Button>
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedTransaction && (
        <Modal title="Edit Transaction" onClose={() => setShowEditModal(false)} maxWidth={400}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label="Transaction Name"
              value={editForm.note}
              onChange={(e) => setEditForm(prev => ({ ...prev, note: e.target.value }))}
            />

            <Input
              label="Amount"
              type="number"
              value={editForm.amount}
              onChange={(e) => setEditForm(prev => ({ ...prev, amount: e.target.value }))}
              startAdornment={getCurrencySymbol(user?.currency)}
            // style={{ textAlign: 'right' }} // Removed to support adornment if added later, standardizing
            />

            <Select
              label="Category"
              value={editForm.category}
              onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {getCategoryEmoji(c.name)} {c.name}
                </option>
              ))}
            </Select>

            <Input
              label="Date"
              type="date"
              value={editForm.date}
              onChange={(e) => setEditForm(prev => ({ ...prev, date: e.target.value }))}
              max={new Date().toISOString().split('T')[0]}
            />

            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <Button
                variant="secondary"
                onClick={() => setShowEditModal(false)}
                style={{ flex: 1 }}
              >
                Cancel
              </Button>
              <Button onClick={saveEdit} style={{ flex: 1 }}>
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <Modal title="Confirm Delete" onClose={() => setShowDeleteConfirm(false)} maxWidth={400}>
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid var(--danger)',
            color: 'var(--danger)',
            padding: 16,
            borderRadius: 8,
            marginBottom: 20,
            fontSize: '0.875rem'
          }}>
            <strong>⚠️ Warning:</strong> This action is permanent and cannot be undone.
          </div>
          <p style={{ marginTop: 0 }}>Are you sure you want to delete this transaction?</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
            <Button
              variant="secondary"
              onClick={() => setShowDeleteConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                del(selectedTransaction._id, true)
                setShowDeleteConfirm(false)
              }}
            >
              Delete
            </Button>
          </div>
        </Modal>
      )}
    </div >
  )
}