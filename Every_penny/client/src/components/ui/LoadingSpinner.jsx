/**
 * LoadingSpinner - Animated loading spinner
 * @param {string} size - 'sm', 'md', or 'lg'
 * @param {string} color - CSS color value
 */
export default function LoadingSpinner({ size = 'md', color = 'var(--primary)' }) {
    const sizes = {
        sm: '16px',
        md: '24px',
        lg: '32px'
    };

    return (
        <div
            className="animate-spin"
            style={{
                width: sizes[size],
                height: sizes[size],
                border: `3px solid ${color}`,
                borderTopColor: 'transparent',
                borderRadius: '50%',
                display: 'inline-block'
            }}
        />
    );
}
