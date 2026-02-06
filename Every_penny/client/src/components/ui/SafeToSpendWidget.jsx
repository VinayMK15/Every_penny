import { useMemo } from 'react';
import { formatAmount } from '../../utils/format';
import { useAuth } from '../../auth/useAuth';

export default function SafeToSpendWidget({ balance, upcomingBills, budget }) {
    const { user } = useAuth();

    const safeAmount = useMemo(() => {
        // Calculate total upcoming bills for next 30 days
        const billsTotal = upcomingBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);

        // User requested logic: Budget - Expense - Upcoming Bills
        // This represents "Disposable Income remaining in this month's budget after accounting for expected bills"
        const remainingBudget = (budget.overallLimit || 0) - (budget.totalExpense || 0);

        // If no budget is set, this might be negative or confusing, but we follow the requested formula.
        // We can assume if budget is 0, they strictly want to see the negative or 0.
        // Or we could fallback to balance logic if budget.overallLimit is 0?
        // Let's stick to the requested formula but handle 0 budget gracefully if possible.
        // If overallLimit is 0, it means no budget set. Let's assume 0.

        return remainingBudget - billsTotal;
    }, [budget, upcomingBills]);

    const isPositive = safeAmount >= 0;
    const billsTotal = upcomingBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
    const remainingBudget = (budget.overallLimit || 0) - (budget.totalExpense || 0);

    return (
        <div className="card card-glass" style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden'
        }}>
            <div style={{ position: 'relative', zIndex: 2 }}>
                <h3 style={{
                    fontSize: '1rem',
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    margin: '0 0 10px 0'
                }}>
                    Safe To Spend
                </h3>
                <div style={{
                    fontSize: '2.5rem',
                    fontWeight: 800,
                    color: isPositive ? 'var(--success)' : 'var(--danger)',
                    lineHeight: 1
                }}>
                    {formatAmount(safeAmount, user?.currency)}
                </div>
                <div style={{
                    marginTop: 8,
                    fontSize: '0.875rem',
                    color: 'var(--text-secondary)'
                }}>
                    Budget Left: {formatAmount(remainingBudget, user?.currency)} - Bills: {formatAmount(billsTotal, user?.currency)}
                </div>
            </div>

            {/* Background Decor */}
            <div style={{
                position: 'absolute',
                right: -20,
                bottom: -20,
                opacity: 0.1,
                transform: 'rotate(-15deg)',
                color: isPositive ? 'var(--success)' : 'var(--danger)'
            }}>
                <svg width="120" height="120" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-13c-.69 0-1.39.26-1.92.79l-4.13 4.13c-.39.39-.39 1.02 0 1.41l4.13 4.13c.53.53 1.23.79 1.92.79 1.57 0 2.76-1.55 2.29-3.07L13.59 12l1.01-3.23c.47-1.52-.72-3.07-2.29-3.07z" />
                </svg>
            </div>
        </div>
    );
}
