import React from 'react';

const Card = ({ 
  children, 
  className = '', 
  title,
  footer,
  ...props 
}) => {
  const baseClasses = 'card bg-card-bg border border-border rounded-xl shadow-md transition-all duration-300 ease-cubic-bezier hover:shadow-lg hover:-translate-y-0.5';
  
  const classes = `${baseClasses} ${className}`;
  
  return (
    <div className={classes} {...props}>
      {title && (
        <div className="border-b border-border px-6 py-4">
          <h3 className="text-lg font-semibold text-text">{title}</h3>
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
      {footer && (
        <div className="border-t border-border px-6 py-4">
          {footer}
        </div>
      )}
    </div>
  );
};

export default Card;