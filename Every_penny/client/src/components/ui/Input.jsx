import React from 'react';

const Input = ({
  label,
  error,
  className = '',
  id,
  type = 'text',
  startAdornment,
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
        {startAdornment && (
          <div style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            paddingLeft: '12px',
            display: 'flex',
            alignItems: 'center',
            pointerEvents: 'none',
            color: 'var(--text-secondary)',
            fontWeight: 'bold'
          }}>
            {startAdornment}
          </div>
        )}
        <input
          id={id}
          type={type}
          style={{
            width: '100%',
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: startAdornment ? '10px 14px 10px 36px' : '10px 14px',
            outline: 'none',
            fontSize: '14px',
            lineHeight: '1.5',
            fontFamily: 'inherit',
            transition: 'border-color 0.2s, box-shadow 0.2s, transform 0.1s',
            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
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
        />
      </div>
      {error && (
        <p style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--danger)' }}>{error}</p>
      )}
    </div>
  );
};

export default Input;