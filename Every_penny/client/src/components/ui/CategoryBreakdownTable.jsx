import { getCurrencySymbol, formatAmount } from '../../utils/format.js';

export default function CategoryBreakdownTable({ data, currency }) {
    const totalExpense = data.reduce((acc, curr) => acc + curr.total, 0);

    return (
        <div className="card">
            <h3 style={{ margin: '0 0 16px 0' }}>Detailed Breakdown</h3>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-default)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                            <th style={{ padding: '12px 0', fontWeight: 500 }}>Category</th>
                            <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'center' }}>Transactions</th>
                            <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>Amount</th>
                            <th style={{ padding: '12px 0', fontWeight: 500, textAlign: 'right' }}>%</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ padding: '24px', textAlign: 'center', opacity: 0.5 }}>
                                    No data available for this period.
                                </td>
                            </tr>
                        ) : (
                            data.map((item) => {
                                const percentage = totalExpense > 0 ? (item.total / totalExpense) * 100 : 0;
                                return (
                                    <tr key={item._id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                        <td style={{ padding: '12px 0' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                                {/* Simple color dot or icon placeholder if we had them */}
                                                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)' }}></div>
                                                <span style={{ fontWeight: 500 }}>{item.name}</span>
                                            </div>
                                            {/* Mini progress bar under name for mobile/visual reinforcement */}
                                            <div style={{ width: '100%', height: 4, background: 'var(--bg-elevated)', borderRadius: 2, marginTop: 6, maxWidth: 100 }}>
                                                <div style={{ width: `${percentage}%`, height: '100%', background: 'var(--primary)', borderRadius: 2 }}></div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px 16px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                            {item.count || 0}
                                        </td>
                                        <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 600 }}>
                                            {formatAmount(item.total, currency)}
                                        </td>
                                        <td style={{ padding: '12px 0', textAlign: 'right', color: 'var(--text-secondary)' }}>
                                            {percentage.toFixed(1)}%
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
