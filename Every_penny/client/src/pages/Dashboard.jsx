import { useEffect, useState, useCallback } from 'react';
import { http } from '../services/http.js';
import { useAuth } from '../auth/useAuth.js';
import { formatAmount, formatDate, getCurrencySymbol } from '../utils/format.js';

import TransactionForm from '../components/forms/TransactionForm.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import AnimatedCounter from '../components/ui/AnimatedCounter.jsx';
import SpendingTrendsChart from '../components/ui/SpendingTrendsChart.jsx';
import UpcomingBillsWidget from '../components/ui/UpcomingBillsWidget.jsx';
import SafeToSpendWidget from '../components/ui/SafeToSpendWidget.jsx';




export default function Dashboard() {
  const { user } = useAuth()
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, balance: 0 })
  const [dateRange, setDateRange] = useState('month')

  const [trends, setTrends] = useState([]) // New state for trends
  const [upcomingBills, setUpcomingBills] = useState([]) // New state for upcoming bills
  const [budget, setBudget] = useState({ overallLimit: 0, totalExpense: 0 })
  const [showTransactionForm, setShowTransactionForm] = useState(false)
  const [transactionType, setTransactionType] = useState('Expense')
  const [loading, setLoading] = useState(true)

  // Function to calculate date range based on period
  // ... (getDateRange function remains the same, assuming it works correctly)
  const getDateRange = useCallback((period) => {
    const now = new Date()
    let start, end

    switch (period) {
      case 'week': {
        const weekStart = new Date(now)
        weekStart.setDate(now.getDate() - now.getDay())
        weekStart.setHours(0, 0, 0, 0)
        start = weekStart
        end = new Date()
        break
      }
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1)
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        break
      case 'overall':
        // For overall, we want all transactions, so we set a very early start date
        start = new Date(2000, 0, 1)
        end = new Date()
        break
      default:
        start = new Date(now.getFullYear(), now.getMonth(), 1)
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    }

    return { start, end }
  }, [])

  // Fetch data for a specific period
  const fetchPeriodData = useCallback(async (period) => {
    try {
      const { start, end } = getDateRange(period)
      const [summaryRes, budgetRes, trendsRes, upcomingRes] = await Promise.all([
        http.get('/api/dashboard/summary', {
          params: { startDate: start.toISOString(), endDate: end.toISOString() }
        }),
        http.get('/api/budgets/summary', { params: { month: new Date().toISOString().slice(0, 7) } }),
        http.get('/api/dashboard/trends', {
          params: { startDate: start.toISOString(), endDate: end.toISOString() }
        }),
        http.get('/api/recurring/upcoming')
      ])

      return {
        summary: {
          totalIncome: summaryRes.data.totalIncome || 0,
          totalExpense: summaryRes.data.totalExpense || 0,
          balance: summaryRes.data.balance || 0,
          initialBalance: summaryRes.data.initialBalance || 0,
          allTimeIncome: summaryRes.data.allTimeIncome || 0,
          allTimeExpense: summaryRes.data.allTimeExpense || 0,
          comparison: summaryRes.data.comparison
        },
        budget: budgetRes.data,
        trends: trendsRes.data,
        upcomingBills: upcomingRes.data
      }
    } catch (err) {
      console.error(`Failed to fetch data for period ${period}:`, err)
      return {
        summary: { totalIncome: 0, totalExpense: 0, balance: 0 },
        budget: { overallLimit: 0, totalExpense: 0 },
        trends: [],
        upcomingBills: []
      }
    }
  }, [getDateRange])

  // Fetch all dashboard data
  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchPeriodData(dateRange)

      setSummary(data.summary)
      setBudget(data.budget)
      setTrends(data.trends)
      setUpcomingBills(data.upcomingBills)
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
    } finally {
      setLoading(false)
    }
  }, [dateRange, fetchPeriodData])

  useEffect(() => {
    if (user) {
      (async () => {
        await fetchDashboardData()
      })()
    }
  }, [user, fetchDashboardData, dateRange])

  const budgetPercentage = budget.overallLimit > 0 ? (budget.totalExpense / budget.overallLimit) * 100 : 0
  const budgetColor = budgetPercentage < 50 ? '#10b981' : budgetPercentage < 80 ? '#f59e0b' : '#ef4444'

  const handleAddTransaction = (type) => {
    setTransactionType(type)
    setShowTransactionForm(true)
  }

  const handleTransactionSuccess = () => {
    fetchDashboardData()
  }

  const getPeriodLabel = (period) => {
    switch (period) {
      case 'week': return 'This Week'
      case 'month': return 'This Month'
      case 'overall': return 'Overall'
      default: return 'This Month'
    }
  }

  // Loading skeleton component
  const LoadingSkeleton = () => (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: 16,
      marginBottom: 20
    }}>
      {[1, 2, 3].map((i) => (
        <div key={i} className="card" style={{
          padding: 16,
          height: 120,
          background: 'linear-gradient(90deg, var(--border) 25%, transparent 50%, var(--border) 75%)',
          backgroundSize: '200% 100%',
          animation: 'loading 1.5s infinite'
        }}>
        </div>
      ))}
    </div>
  )

  // Empty state component
  const EmptyState = ({ title, message, actionText, onAction }) => (
    <div style={{
      textAlign: 'center',
      padding: 40,
      color: 'var(--text-secondary)'
    }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
      <h3 style={{ margin: '0 0 8px 0' }}>{title}</h3>
      <p style={{ margin: '0 0 16px 0' }}>{message}</p>
      {onAction && (
        <button
          className="btn"
          onClick={onAction}
          style={{
            background: 'var(--accent)',
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: 4,
            cursor: 'pointer'
          }}
        >
          {actionText}
        </button>
      )}
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div></div> {/* Spacer since title is removed but flex needs to position dropdown */}
        <div>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{ padding: '8px 12px' }}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="overall">Overall</option>
          </select>
        </div>
      </div>

      <style jsx>{`
        .dashboard-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
          margin-bottom: 2rem;
        }

        @media (min-width: 1024px) {
          .dashboard-grid {
            grid-template-columns: repeat(3, 1fr);
            grid-template-rows: auto auto;
          }
          
          .col-span-2 {
            grid-column: span 2;
          }
        }
           
         @keyframes loading {
           0% { background-position: 200% 0; }
           100% { background-position: -200% 0; }
         }
      `}</style>

      {loading ? (
        <LoadingSkeleton />
      ) : (
        <div className="dashboard-grid">
          {/* 1. Income Card */}
          <StatCard
            title="Income"
            value={<AnimatedCounter value={summary.totalIncome} prefix={getCurrencySymbol(user?.currency)} decimals={2} />}
            color="success"
            trend={summary.comparison ? (summary.comparison.incomePct > 0 ? 'up' : summary.comparison.incomePct < 0 ? 'down' : 'neutral') : null}
            trendValue={summary.comparison ? `${Math.abs(summary.comparison.incomePct).toFixed(1)}%` : null}
            icon={<span>↓</span>}
            action={
              <button
                onClick={() => handleAddTransaction('Income')}
                className="btn btn-success"
                style={{ width: '100%', padding: '10px', fontSize: '0.875rem' }}
              >
                Add Income
              </button>
            }
          />

          {/* 2. Expense Card */}
          <StatCard
            title="Expenses"
            value={<AnimatedCounter value={summary.totalExpense} prefix={getCurrencySymbol(user?.currency)} decimals={2} />}
            color="danger"
            trend={summary.comparison ? (summary.comparison.expensePct > 0 ? 'up' : summary.comparison.expensePct < 0 ? 'down' : 'neutral') : null}
            trendValue={summary.comparison ? `${Math.abs(summary.comparison.expensePct).toFixed(1)}%` : null}
            icon={<span>↑</span>}
            action={
              <button
                onClick={() => handleAddTransaction('Expense')}
                className="btn btn-danger"
                style={{ width: '100%', padding: '10px', fontSize: '0.875rem' }}
              >
                Add Expense
              </button>
            }
          />

          {/* 3. Total Balance Card */}
          <StatCard
            title="Total Balance"
            value={<AnimatedCounter value={Math.abs(summary.balance)} prefix={summary.balance >= 0 ? getCurrencySymbol(user?.currency) : `-${getCurrencySymbol(user?.currency)}`} decimals={2} />}
            color={summary.balance >= 0 ? 'success' : 'danger'}
            trend={null}
            icon={
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 1L3 5V11C3 16.55 6.84 21.74 12 23C17.16 21.74 21 16.55 21 11V5L12 1Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            }
            action={
              <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '8px', lineHeight: '1.4' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Initial:</span> <span>{formatAmount(summary.initialBalance || 0, user?.currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                  <span>+ Income:</span> <span>{formatAmount(summary.allTimeIncome || 0, user?.currency)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--danger)' }}>
                  <span>- Expense:</span> <span>{formatAmount(summary.allTimeExpense || 0, user?.currency)}</span>
                </div>
              </div>
            }
          />

          {/* 4. Spending Trends (Spans 2 columns, Natural Height) */}
          <div className="card card-glass col-span-2" style={{ minHeight: 400, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0 }}>Spending Activity</h3>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ fontSize: 12, opacity: 0.7 }}>{getPeriodLabel(dateRange)}</div>
              </div>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <SpendingTrendsChart data={trends} />
            </div>
          </div>

          {/* 5. Sidebar (Spans 1 column, Natural Height) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Safe To Spend */}
            <div style={{ flex: '0 0 auto' }}>
              <SafeToSpendWidget
                balance={summary.balance}
                upcomingBills={upcomingBills}
                budget={budget}
              />
            </div>

            {/* Upcoming Bills (Natural Height) */}
            <div className="card card-glass" style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>Upcoming</h3>
              </div>
              <div style={{ flex: 1 }}>
                <UpcomingBillsWidget bills={upcomingBills} />
              </div>
            </div>

            {/* Budget Progress (Mini) */}
            {budget.overallLimit > 0 && (
              <div className="card card-glass card-hover">
                <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>Budget</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                  <span>{Math.round(budgetPercentage)}%</span>
                  <span>{formatAmount(budget.overallLimit - budget.totalExpense, user?.currency)} left</span>
                </div>
                <div style={{ width: '100%', height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(budgetPercentage, 100)}%`, height: '100%', background: budgetColor }}></div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* Transaction Form Modal */}
      {
        showTransactionForm && (
          <TransactionForm
            initialType={transactionType}
            onClose={() => setShowTransactionForm(false)}
            onSuccess={handleTransactionSuccess}
          />
        )
      }

      <style jsx>{`
         @keyframes loading {
           0% { background-position: 200% 0; }
           100% { background-position: -200% 0; }
         }
       `}</style>
    </div >
  )
}
