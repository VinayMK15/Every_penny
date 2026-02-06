import React from 'react';

const Select = ({
  label,
  error,
  className = '',
  id,
  children,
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
        <select
          id={id}
          style={{
            width: '100%',
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 32px 10px 14px', // Extra right padding for chevron
            outline: 'none',
            fontSize: '14px',
            lineHeight: '1.5',
            fontFamily: 'inherit',
            transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.1s',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            appearance: 'none', // Remove default arrow to style consistently if needed, or keep standard
            cursor: 'pointer',
            backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
            backgroundPosition: 'right 0.5rem center',
            backgroundRepeat: 'no-repeat',
            backgroundSize: '1.5em 1.5em',
            ...style
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'var(--primary)';
            e.target.style.boxShadow = '0 0 0 3px var(--primary-glow)';
            e.target.style.transform = 'translateY(-1px)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'var(--border-default)';
            e.target.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
            e.target.style.transform = 'translateY(0)';
          }}
          className={className}
          {...props}
        >
          {children}
        </select>
      </div>
      {error && (
        <p style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--danger)' }}>{error}</p>
      )}
    </div>
  );
};

export default Select;