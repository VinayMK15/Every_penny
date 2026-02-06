import React, { useEffect } from 'react';
import { Button } from './index';

/**
 * Reusable Modal Component
 * 
 * @param {Object} props
 * @param {string} props.title - Modal title
 * @param {React.ReactNode} props.children - Modal content
 * @param {Function} props.onClose - Function to close the modal
 * @param {boolean} props.show - Function to control visibility (optional if conditional rendering used)
 * @param {string} props.maxWidth - Max width of the modal (default: 500px)
 */
const Modal = ({ title, children, onClose, maxWidth = 500 }) => {

    // Handle ESC key to close
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', handleEsc);
        return () => document.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
        }}>
            {/* Backdrop */}
            <div
                onClick={onClose}
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    backdropFilter: 'blur(8px)',
                    animation: 'fadeIn 0.2s ease-out'
                }}
            />

            {/* Modal Content */}
            <div
                className="card-glass"
                style={{
                    position: 'relative',
                    width: '100%',
                    maxWidth: maxWidth,
                    borderRadius: 24,
                    padding: 0,
                    boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    overflow: 'hidden',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '24px 24px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
                }}>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600 }}>{title}</h3>
                    <Button
                        variant="ghost"
                        onClick={onClose}
                        style={{
                            width: 32,
                            height: 32,
                            padding: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '50%',
                            fontSize: '1.25rem',
                            color: 'var(--text-secondary)'
                        }}
                    >
                        ×
                    </Button>
                </div>

                {/* Body */}
                <div style={{
                    padding: 24,
                    overflowY: 'auto',
                    flex: 1
                }}>
                    {children}
                </div>
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(20px) scale(0.98); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>
        </div>
    );
};

export default Modal;
