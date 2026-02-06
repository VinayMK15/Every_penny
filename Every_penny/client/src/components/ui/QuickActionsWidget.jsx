import React from 'react';

export default function QuickActionsWidget({ onQuickAdd }) {
    const actions = [
        { label: 'Coffee', amount: 5, icon: '☕' },
        { label: 'Lunch', amount: 15, icon: '🍔' },
        { label: 'Groceries', amount: 50, icon: '🛒' },
        { label: 'Transport', amount: 20, icon: '🚌' },
    ];

    return (
        <div className="card card-glass" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Quick Add</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, height: '100%' }}>
                {actions.map((action) => (
                    <button
                        key={action.label}
                        className="btn btn-secondary"
                        onClick={() => onQuickAdd(action)}
                        style={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                            justifyContent: 'center',
                            alignItems: 'center',
                            fontSize: '0.8rem',
                            padding: 8
                        }}
                    >
                        <span style={{ fontSize: '1.2rem' }}>{action.icon}</span>
                        <span>{action.label}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
