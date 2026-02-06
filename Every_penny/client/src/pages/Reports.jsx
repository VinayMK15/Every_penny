import { useEffect, useState, useCallback } from 'react';
import { http } from '../services/http.js';
import { useAuth } from '../auth/useAuth.js';
import { formatAmount, getCurrencySymbol, formatDate } from '../utils/format.js';
import { PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, Sector, AreaChart, Area, ComposedChart, Line, ReferenceLine, Label } from 'recharts';
import StatCard from '../components/ui/StatCard.jsx';
import AnimatedCounter from '../components/ui/AnimatedCounter.jsx';
import CategoryBreakdownTable from '../components/ui/CategoryBreakdownTable.jsx';

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#ef4444', '#a78bfa', '#ec4899', '#8b5cf6']

export default function Reports() {
  const { user } = useAuth()

  // Chart Data
  const [pieData, setPieData] = useState([])
  const [monthlyData, setMonthlyData] = useState([])
  const [trendData, setTrendData] = useState([])
  const [categories, setCategories] = useState([])

  // Loading states
  const [loading, setLoading] = useState(false)

  // Filters
  const [dateRange, setDateRange] = useState('month')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  })

  // Date Helpers
  const getCurrentMonth = useCallback(() => {
    const d = new Date()
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
  }, [])

  const getDateParams = useCallback(() => {
    const params = {}
    const today = new Date()

    switch (dateRange) {
      case 'today': {
        params.startDate = new Date(today.setHours(0, 0, 0, 0)).toISOString()
        params.endDate = new Date(today.setHours(23, 59, 59, 999)).toISOString()
        break
      }
      case 'week': {
        const weekStart = new Date(today)
        weekStart.setDate(today.getDate() - today.getDay())
        params.startDate = new Date(weekStart.setHours(0, 0, 0, 0)).toISOString()
        params.endDate = new Date().toISOString()
        break
      }
      case 'month': {
        const monthStr = getCurrentMonth()
        const d = new Date(`${monthStr}-01`)
        params.startDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString()
        params.endDate = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString()
        break
      }
      case 'last3months': {
        const d = new Date()
        d.setMonth(d.getMonth() - 2)
        params.startDate = new Date(d.getFullYear(), d.getMonth(), 1).toISOString()
        params.endDate = new Date().toISOString()
        break
      }
      case 'last6months': {
        const d = new Date()
        d.setMonth(d.getMonth() - 5)
        params.startDate = new Date(d.getFullYear(), d.getMonth(), 1).toISOString()
        params.endDate = new Date().toISOString()
        break
      }
      case 'ytd': {
        const d = new Date()
        params.startDate = new Date(d.getFullYear(), 0, 1).toISOString()
        params.endDate = new Date().toISOString()
        break
      }
      case 'custom': {
        if (customStart && customEnd) {
          params.startDate = new Date(customStart).toISOString()
          params.endDate = new Date(customEnd).toISOString()
        }
        break
      }
      default:
        break
    }

    return params
  }, [dateRange, customStart, customEnd, getCurrentMonth])

  // Initial Load
  useEffect(() => {
    http.get('/api/categories').then((r) => setCategories(r.data)).catch(() => setCategories([]))
  }, [])

  // Main Data Load
  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      try {
        const params = getDateParams()

        // 1. Pie Data (Expenses)
        const pieRes = await http.get('/api/reports/pie', { params })
        setPieData(pieRes.data)

        // 2. Trend Data (All types)
        const trendRes = await http.get('/api/dashboard/trends', { params })
        setTrendData(trendRes.data)

        // 3. Monthly (Single Month)
        const monthlyRes = await http.get('/api/reports/monthly', { params: { month: selectedMonth } })
        setMonthlyData(monthlyRes.data)

      } catch (error) {
        console.error('Failed to load report data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [getDateParams, selectedMonth])

  // --- Derived Metrics ---
  const totalExpense = pieData.reduce((acc, curr) => acc + curr.total, 0)
  const totalIncome = trendData.reduce((acc, curr) => acc + (curr.income || 0), 0)
  const totalSavings = totalIncome - totalExpense
  const savingsRate = totalIncome > 0 ? (totalSavings / totalIncome) * 100 : 0

  // Calculate Average Daily Spend
  // Ideally use the actual days in the filtered range
  const daysInView = trendData.length || 1
  const dailyAverageSpend = totalExpense / daysInView

  const topCategory = pieData.length > 0 ? pieData[0] : null

  // Chart Interactivity
  const [activeIndex, setActiveIndex] = useState(0)
  const renderActiveShape = (props) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
    return (
      <g>
        <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius + 8} startAngle={startAngle} endAngle={endAngle} fill={fill} />
        <Sector cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle} innerRadius={outerRadius + 4} outerRadius={outerRadius + 8} fill={fill} />
      </g>
    );
  };

  return (
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 32, position: 'relative', minHeight: '60px' }}>
        <h2 style={{
          margin: 0,
          fontSize: '2.5rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, var(--text-primary) 0%, var(--text-secondary) 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '-0.025em',
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          pointerEvents: 'none'
        }}>
          Financial Analytics
        </h2>

        {/* Glass Filter Bar */}
        <div style={{
          display: 'flex',
          gap: 12,
          padding: 8,
          background: 'rgba(255,255,255,0.05)',
          backdropFilter: 'blur(10px)',
          borderRadius: 12,
          flexWrap: 'wrap',
          border: '1px solid rgba(255,255,255,0.1)',
          zIndex: 10
        }}>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input"
            style={{ width: 'auto', margin: 0, height: 36, padding: '0 12px' }}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="last3months">Last 3 Months</option>
            <option value="last6months">Last 6 Months</option>
            <option value="ytd">Year to Date</option>
            <option value="custom">Custom Range</option>
          </select>

          {dateRange === 'custom' && (
            <>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="input" style={{ width: 'auto', height: 36 }} />
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="input" style={{ width: 'auto', height: 36 }} />
            </>
          )}


        </div>
      </div>

      {/* Enhanced Summary Stats */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {/* Savings Rate Card */}
        <StatCard
          title="Savings Rate"
          value={<AnimatedCounter value={savingsRate} prefix="" decimals={1} suffix="%" />}
          color={savingsRate >= 20 ? "success" : savingsRate >= 10 ? "warning" : "danger"}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
              <path d="M22 12A10 10 0 0 0 12 2v10z" />
            </svg>
          }
        />

        {/* Daily Average Spend Card */}
        <StatCard
          title="Daily Average Spend"
          value={<AnimatedCounter value={dailyAverageSpend} prefix={getCurrencySymbol(user?.currency)} decimals={2} />}
          color="info"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          }
        />

        {/* Top Category Card */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 12,
            background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.6-3.3.7 1.2 1.9 2.1 2.9 2.8Z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Top Expense</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{topCategory ? topCategory.name : 'None'}</div>
            <div style={{ fontSize: '0.875rem', opacity: 0.7 }}>
              {topCategory ? formatAmount(topCategory.total, user?.currency) : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Charts Area */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24, marginBottom: 24 }}>

        {/* Activity Trend (Composed Chart) */}
        <div className="card">
          <h3 style={{ margin: '0 0 20px 0' }}>Activity Overview</h3>
          <div style={{ height: 320 }}>
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendData} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                  <defs>
                    <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatDate} stroke="var(--text-secondary)" fontSize={12} minTickGap={30} />
                  <YAxis stroke="var(--text-secondary)" fontSize={12} tickFormatter={(val) => `${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`} />
                  <Tooltip
                    contentStyle={{ background: 'var(--bg-elevated)', border: 'none', borderRadius: 8, boxShadow: 'var(--shadow-lg)' }}
                    labelFormatter={formatDate}
                    formatter={(value) => formatAmount(value, user?.currency)}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <ReferenceLine y={dailyAverageSpend} label="Avg Spend" stroke="var(--text-secondary)" strokeDasharray="3 3" />

                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} fillOpacity={0.6} />
                  <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} fillOpacity={0.6} />
                  <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#6366f1" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.5 }}>
                No activity data
              </div>
            )}
          </div>
        </div>

        {/* Expense Distribution (Donut) */}
        <div className="card">
          <h3 style={{ margin: '0 0 20px 0' }}>Expense Breakdown</h3>
          <div style={{ height: 320 }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    activeIndex={activeIndex}
                    activeShape={renderActiveShape}
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    dataKey="total"
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    paddingAngle={2}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="transparent" />
                    ))}
                    {/* Center Label for Total Expense */}
                    <Label
                      value={formatAmount(totalExpense, user?.currency)}
                      position="centerBottom"
                      dy={-10}
                      className="donut-label-value"
                      style={{ fontSize: '24px', fontWeight: 'bold', fill: 'var(--text-primary)' }}
                    />
                    <Label
                      value="Total Expense"
                      position="centerTop"
                      dy={10}
                      className="donut-label-text"
                      style={{ fontSize: '14px', fill: 'var(--text-secondary)' }}
                    />
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatAmount(value, user?.currency)}
                    contentStyle={{ background: 'var(--bg-elevated)', border: 'none', borderRadius: 8 }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.5 }}>
                No spending data
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Breakdown & Monthly Comparison */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
        {/* Detailed Table */}
        <CategoryBreakdownTable data={pieData} currency={user?.currency} />

        {/* Historical Comparison */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0 }}>Monthly Performance</h3>
            <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="input" style={{ width: 'auto', padding: '4px 8px', height: 32 }} />
          </div>
          <div style={{ height: 300 }}>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} barSize={50}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" fontSize={12} />
                  <YAxis hide />
                  <Tooltip
                    cursor={{ fill: 'var(--bg-elevated)' }}
                    contentStyle={{ background: 'var(--bg-elevated)', border: 'none', borderRadius: 8 }}
                    formatter={(val) => formatAmount(val, user?.currency)}
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.5 }}>
                No data for selected month
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CSS for custom labels if needed */}
      <style jsx global>{`
        .donut-label-value {
          font-size: 1.5rem;
          font-weight: 700;
          fill: var(--text-primary);
        }
        .donut-label-text {
          font-size: 0.875rem;
          fill: var(--text-secondary);
        }
      `}</style>
    </div>
  )
}