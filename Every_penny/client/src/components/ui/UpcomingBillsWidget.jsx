
import { formatAmount, formatDate } from '../../utils/format';
import { useAuth } from '../../auth/useAuth';
import { useNavigate } from 'react-router-dom';

export default function UpcomingBillsWidget({ bills }) {
    const { user } = useAuth();
    const navigate = useNavigate();

    if (!bills || bills.length === 0) {
        return (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)' }}>
                <div style={{ marginBottom: 12 }}>🎉 No upcoming bills!</div>
                <button
                    onClick={() => navigate('/app/budgets-recurring')}
                    style={{
                        background: 'none',
                        border: '1px solid var(--accent)',
                        color: 'var(--accent)',
                        padding: '4px 12px',
                        borderRadius: 4,
                        cursor: 'pointer',
                        fontSize: 12
                    }}
                >
                    Manage Recurring
                </button>
            </div>
        );
    }

    return (
        <div>
            {bills.map((bill) => {
                // Determine urgency color
                let urgencyColor = 'var(--text)';
                if (bill.daysRemaining <= 3) urgencyColor = '#ef4444'; // Red for very soon
                else if (bill.daysRemaining <= 7) urgencyColor = '#f59e0b'; // Orange for soon

                return (
                    <div key={bill._id} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 0',
                        borderBottom: '1px solid var(--border)'
                    }}>
                        <div>
                            <div style={{ fontWeight: 500 }}>{bill.name}</div>
                            <div style={{ fontSize: 12, color: urgencyColor, fontWeight: 500 }}>
                                {bill.daysRemaining === 0 ? 'Due Today' :
                                    bill.daysRemaining === 1 ? 'Due Tomorrow' :
                                        `Due in ${bill.daysRemaining} days`}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 600 }}>{formatAmount(bill.amount, user?.currency)}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                {formatDate(bill.nextDate)}
                            </div>
                        </div>
                    </div>
                );
            })}

            <div style={{ marginTop: 12, textAlign: 'center' }}>
                <button
                    onClick={() => navigate('/app/budgets-recurring')}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--accent)',
                        cursor: 'pointer',
                        fontSize: 12,
                        textDecoration: 'underline'
                    }}
                >
                    View all recurring
                </button>
            </div>
        </div>
    );
}
