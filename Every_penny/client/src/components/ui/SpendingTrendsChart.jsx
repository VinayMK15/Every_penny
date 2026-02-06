
import { ComposedChart, Bar, Line, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { formatAmount, formatDate } from '../../utils/format';
import { useAuth } from '../../auth/useAuth';

export default function SpendingTrendsChart({ data }) {
    const { user } = useAuth();

    if (!data || data.length === 0) {
        return (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)' }}>
                No spending data for this period
            </div>
        );
    }

    return (
        <div style={{ height: '100%', width: '100%', minHeight: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                    <defs>
                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis
                        dataKey="date"
                        tickFormatter={(str) => {
                            const date = new Date(str);
                            return `${date.getDate()}/${date.getMonth() + 1}`;
                        }}
                        stroke="var(--text-secondary)"
                        fontSize={12}
                        tickLine={false}
                        minTickGap={30}
                    />
                    <YAxis
                        stroke="var(--text-secondary)"
                        fontSize={12}
                        tickLine={false}
                        tickFormatter={(val) => `${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`}
                    />
                    <Tooltip
                        contentStyle={{ background: 'var(--bg-elevated)', border: 'none', borderRadius: 8, boxShadow: 'var(--shadow-lg)' }}
                        labelFormatter={formatDate}
                        formatter={(value) => formatAmount(value, user?.currency)}
                    />
                    <Legend verticalAlign="top" height={36} />

                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} fillOpacity={0.7} />
                    <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} fillOpacity={0.7} />
                    <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#6366f1" strokeWidth={3} dot={false} />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}
