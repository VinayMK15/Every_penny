import React from 'react';

const Textarea = ({
    label,
    error,
    className = '',
    id,
    rows = 4,
    style = {},
    ...props
}) => {
    return (
        <div style={{ width: '100%' }}>
            {label && (
                <label
                    htmlFor={id}
                    style={{
                        display: 'block',
                        marginBottom: '8px',
                        fontSize: '0.875rem',
                        fontWeight: 500,
                        color: 'var(--text-secondary)'
                    }}
                >
                    {label}
                </label>
            )}
            <div style={{ position: 'relative' }}>
                <textarea
                    id={id}
                    rows={rows}
                    style={{
                        width: '100%',
                        background: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        padding: '12px 16px',
                        outline: 'none',
                        fontSize: '14px',
                        lineHeight: '1.5',
                        resize: 'vertical',
                        minHeight: '100px',
                        fontFamily: 'inherit',
                        transition: 'border-color 0.2s, box-shadow 0.2s',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                        ...style
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = 'var(--primary)';
                        e.target.style.boxShadow = '0 0 0 3px var(--primary-glow)';
                    }}
                    onBlur={(e) => {
                        e.target.style.borderColor = 'var(--border-default)';
                        e.target.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                    }}
                    className={className}
                    {...props}
                />
            </div>
            {error && (
                <p style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--danger)' }}>{error}</p>
            )}
        </div>
    );
};

export default Textarea;
