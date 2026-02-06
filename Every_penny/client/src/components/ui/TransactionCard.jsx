import AnimatedCounter from './AnimatedCounter.jsx';
import { getCurrencySymbol } from '../../utils/format.js';
import { getCategoryIcon } from '../../utils/icons.jsx';

/**
 * TransactionCard - Premium transaction card with gradients and animations
 */
export default function TransactionCard({
    transaction,
    currency,
    onEdit,
    onDelete,
    className = ''
}) {
    const { _id, type, amount, note, date, category } = transaction;
    const isIncome = type === 'Income';

    const currencySymbol = getCurrencySymbol(currency);



    const formatDate = (dateString) => {
        const d = new Date(dateString);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (d.toDateString() === today.toDateString()) return 'Today';
        if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';

        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    return (
        <div
            className={`card ${className}`}
            style={{
                position: 'relative',
                overflow: 'hidden',
                borderLeft: `4px solid ${isIncome ? 'var(--success)' : 'var(--danger)'}`,
                transition: 'all var(--transition-base)',
                background: 'var(--bg-card)'
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = isIncome
                    ? 'var(--shadow-lg), 0 0 20px rgba(16, 185, 129, 0.2)'
                    : 'var(--shadow-lg), 0 0 20px rgba(239, 68, 68, 0.2)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
            }}
        >
            {/* Decorative gradient orb */}
            <div style={{
                position: 'absolute',
                top: -40,
                right: -40,
                width: 120,
                height: 120,
                borderRadius: '50%',
                background: isIncome
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'rgba(239, 68, 68, 0.08)',
                filter: 'blur(40px)',
                pointerEvents: 'none'
            }} />

            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 'var(--space-4)',
                position: 'relative'
            }}>
                {/* Left: Category Icon + Details */}
                <div style={{
                    display: 'flex',
                    gap: 'var(--space-3)',
                    alignItems: 'flex-start',
                    flex: 1,
                    minWidth: 0
                }}>
                    {/* Category Icon */}
                    <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: 'var(--radius-lg)',
                        background: isIncome
                            ? 'rgba(16, 185, 129, 0.1)'
                            : 'rgba(239, 68, 68, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem',
                        flexShrink: 0
                    }}>
                        {getCategoryIcon(category?.name, { width: 24, height: 24 })}
                    </div>

                    {/* Transaction Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                        {/* Title */}
                        <div style={{
                            fontWeight: 600,
                            fontSize: '1.0625rem',
                            marginBottom: 'var(--space-1)',
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                        }}>
                            {note || 'Untitled Transaction'}
                        </div>

                        {/* Meta info */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-2)',
                            fontSize: '0.875rem',
                            color: 'var(--text-secondary)',
                            flexWrap: 'wrap'
                        }}>
                            <span style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-1)'
                            }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                                    <path d="M16 2V6M8 2V6M3 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                </svg>
                                {formatDate(date)}
                            </span>

                            <span style={{ opacity: 0.5 }}>•</span>

                            <span style={{
                                padding: '2px 8px',
                                borderRadius: 'var(--radius-full)',
                                background: isIncome
                                    ? 'rgba(16, 185, 129, 0.1)'
                                    : 'rgba(239, 68, 68, 0.1)',
                                color: isIncome ? 'var(--success)' : 'var(--danger)',
                                fontSize: '0.8125rem',
                                fontWeight: 500
                            }}>
                                {category?.name || 'Uncategorized'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Right: Amount + Type Badge */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 'var(--space-2)',
                    flexShrink: 0
                }}>
                    {/* Amount */}
                    <div style={{
                        fontSize: '1.25rem',
                        fontWeight: 700,
                        color: isIncome ? 'var(--success)' : 'var(--danger)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                    }}>
                        <span style={{ fontSize: '0.875rem' }}>
                            {isIncome ? '+' : '-'}
                        </span>
                        <AnimatedCounter
                            value={amount}
                            prefix={currencySymbol}
                            decimals={2}
                            duration={800}
                        />
                    </div>

                    {/* Type Badge */}
                    <div style={{
                        padding: '4px 10px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        background: isIncome
                            ? 'linear-gradient(135deg, var(--success), hsl(155, 70%, 40%))'
                            : 'linear-gradient(135deg, var(--danger), hsl(0, 85%, 52%))',
                        color: 'white',
                        boxShadow: isIncome
                            ? '0 2px 8px rgba(16, 185, 129, 0.3)'
                            : '0 2px 8px rgba(239, 68, 68, 0.3)'
                    }}>
                        {type}
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div style={{
                display: 'flex',
                gap: 'var(--space-2)',
                justifyContent: 'flex-end',
                marginTop: 'var(--space-4)',
                paddingTop: 'var(--space-4)',
                borderTop: '1px solid var(--border-subtle)'
            }}>
                <button
                    onClick={() => onEdit?.(transaction)}
                    className="btn btn-secondary"
                    style={{
                        padding: '8px 16px',
                        fontSize: '0.875rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M18.5 2.50001C18.8978 2.10219 19.4374 1.87869 20 1.87869C20.5626 1.87869 21.1022 2.10219 21.5 2.50001C21.8978 2.89784 22.1213 3.43741 22.1213 4.00001C22.1213 4.56262 21.8978 5.10219 21.5 5.50001L12 15L8 16L9 12L18.5 2.50001Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Edit
                </button>

                <button
                    onClick={() => onDelete?.(transaction)}
                    className="btn btn-danger"
                    style={{
                        padding: '8px 16px',
                        fontSize: '0.875rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M3 6H5H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Delete
                </button>
            </div>
        </div>
    );
}
