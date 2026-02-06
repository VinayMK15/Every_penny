
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { useState, useEffect } from 'react'
import { http } from '../services/http.js'
import InitialBalanceModal from '../components/modals/InitialBalanceModal.jsx'
import { formatAmount } from '../utils/format.js'
import { useBalanceRefresh } from '../hooks/useBalanceRefresh.js'
import { Button, ThemeToggle } from '../components/ui'
import { useTheme } from '../context/ThemeContext.jsx'
import Sidebar from '../components/layout/Sidebar.jsx'
import Topbar from '../components/layout/Topbar.jsx'
import './layout.css'

/**
 * Main application layout component
 * Provides consistent navigation, header, and structure across all pages
 */
export default function Layout() {
  // Authentication context
  const { user, justRegistered, logout, loading } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  // Check if current page is the reports page (special handling)
  const isReportsPage = location.pathname === '/app/reports'

  // Search functionality state
  const [searchTerm, setSearchTerm] = useState('')

  // Initial balance modal state
  const [showInitialBalanceModal, setShowInitialBalanceModal] = useState(justRegistered && user && !user.hasSetInitialBalance)

  // Current balance display state
  const [currentBalance, setCurrentBalance] = useState(0)

  // Error state
  const [error, setError] = useState('')

  /**
   * Fetch current user balance by calculating from initial balance, income, and expenses
   */
  const fetchCurrentBalance = () => {
    if (user) {
      // Get summary data to calculate current balance
      http.get('/api/dashboard/summary')
        .then((res) => {
          const { totalIncome, totalExpense } = res.data
          const initialBalance = user.initialBalance || 0
          const balance = initialBalance + totalIncome - totalExpense
          setCurrentBalance(balance)
        })
        .catch((err) => {
          console.error('Failed to fetch balance:', err)
          setError('Failed to load balance information')
          // Fallback to initial balance only
          setCurrentBalance(user.initialBalance || 0)
        })
    }
  }

  /**
   * Fetch balance when user data changes
   */
  useEffect(() => {
    if (!loading && user) {
      fetchCurrentBalance()
    }
  }, [user, loading])

  /**
   * Listen for balance refresh events from other components
   */
  useBalanceRefresh(fetchCurrentBalance)

  // Show loading state while auth is initializing
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '18px'
      }}>
        Loading...
      </div>
    )
  }

  // Show error state if there's an authentication error
  if (error) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        padding: '20px',
        textAlign: 'center'
      }}>
        <h2>Error</h2>
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: '20px',
            padding: '10px 20px',
            background: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Reload Page
        </button>
      </div>
    )
  }

  return (
    <div className="app">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="content">
        {/* New Topbar */}
        <Topbar currentBalance={currentBalance} />

        <main>
          <Outlet />
        </main>
      </div>

      {/* Initial Balance Modal (shown after registration) */}
      {showInitialBalanceModal && user && (
        <InitialBalanceModal onClose={() => setShowInitialBalanceModal(false)} />
      )}
    </div>
  )
}