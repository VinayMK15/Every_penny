/**
 * StatCard - Modern stat card with gradient backgrounds and icons
 */
export default function StatCard({
    title,
    value,
    icon,
    color = 'primary',
    trend,
    trendValue,
    action,
    className = ''
}) {
    const colorSchemes = {
        primary: {
            gradient: 'linear-gradient(135deg, var(--primary), var(--primary-dark))',
            bg: 'rgba(99, 102, 241, 0.1)',
            text: 'hsl(245, 85%, 65%)',
            glow: '0 0 20px rgba(99, 102, 241, 0.3)'
        },
        success: {
            gradient: 'linear-gradient(135deg, hsl(155, 70%, 50%), hsl(155, 70%, 40%))',
            bg: 'rgba(16, 185, 129, 0.1)',
            text: 'hsl(155, 70%, 50%)',
            glow: '0 0 20px rgba(16, 185, 129, 0.3)'
        },
        danger: {
            gradient: 'linear-gradient(135deg, hsl(0, 85%, 62%), hsl(0, 85%, 52%))',
            bg: 'rgba(239, 68, 68, 0.1)',
            text: 'hsl(0, 85%, 62%)',
            glow: '0 0 20px rgba(239, 68, 68, 0.3)'
        },
        info: {
            gradient: 'linear-gradient(135deg, hsl(200, 90%, 55%), hsl(200, 90%, 45%))',
            bg: 'rgba(34, 211, 238, 0.1)',
            text: 'hsl(200, 90%, 55%)',
            glow: '0 0 20px rgba(34, 211, 238, 0.3)'
        }
    };

    const scheme = colorSchemes[color] || colorSchemes.primary;

    return (
        <div
            className={`card ${className}`}
            style={{
                position: 'relative',
                overflow: 'hidden',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                transition: 'all var(--transition-base)'
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = `var(--shadow-xl), ${scheme.glow}`;
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
            }}
        >
            {/* Decorative gradient orb */}
            <div style={{
                position: 'absolute',
                top: -30,
                right: -30,
                width: 100,
                height: 100,
                borderRadius: '50%',
                background: scheme.bg,
                filter: 'blur(40px)',
                opacity: 0.6,
                pointerEvents: 'none'
            }} />

            {/* Icon */}
            {icon && (
                <div style={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius-lg)',
                    background: scheme.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: scheme.text
                }}>
                    {icon}
                </div>
            )}

            {/* Title */}
            <div style={{
                fontSize: '0.875rem',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                marginBottom: 'var(--space-2)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
            }}>
                {title}
            </div>

            {/* Value */}
            <div style={{
                fontSize: '2rem',
                fontWeight: 700,
                color: scheme.text,
                marginBottom: trend ? 'var(--space-2)' : 'var(--space-4)'
            }}>
                {value}
            </div>

            {/* Trend indicator */}
            {trend && (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-1)',
                    fontSize: '0.875rem',
                    color: trend === 'neutral' ? 'var(--text-secondary)' :
                        (trend === 'up' && color === 'danger') ? 'var(--danger)' : // Expense going up is bad
                            (trend === 'down' && color === 'danger') ? 'var(--success)' : // Expense going down is good
                                (trend === 'up' ? 'var(--success)' : 'var(--danger)'), // Default (Income/Balance): Up is good
                    marginBottom: action ? 'var(--space-4)' : 0
                }}>
                    {trend === 'up' ? '↗' : (trend === 'down' ? '↘' : '•')}
                    <span>{trendValue}</span>
                </div>
            )}

            {/* Action button */}
            {action && (
                <div style={{ marginTop: 'auto' }}>
                    {action}
                </div>
            )}
        </div>
    );
}
