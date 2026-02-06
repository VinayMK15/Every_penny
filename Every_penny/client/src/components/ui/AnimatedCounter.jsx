import { useEffect, useState, useRef } from 'react';

/**
 * AnimatedCounter - Smoothly animates numbers from 0 to target value
 * Perfect for dashboard statistics
 */
export default function AnimatedCounter({
    value,
    duration = 1000,
    prefix = '',
    suffix = '',
    decimals = 0
}) {
    const [count, setCount] = useState(0);
    const countRef = useRef(0);
    const startTimeRef = useRef(null);
    const animationFrameRef = useRef(null);

    useEffect(() => {
        const targetValue = typeof value === 'number' ? value : parseFloat(value) || 0;

        // Don't animate if value hasn't changed
        if (countRef.current === targetValue) return;

        const animate = (timestamp) => {
            if (!startTimeRef.current) {
                startTimeRef.current = timestamp;
            }

            const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);

            // Easing function for smooth animation
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);

            const currentCount = countRef.current + (targetValue - countRef.current) * easeOutQuart;

            setCount(currentCount);

            if (progress < 1) {
                animationFrameRef.current = requestAnimationFrame(animate);
            } else {
                setCount(targetValue);
                countRef.current = targetValue;
                startTimeRef.current = null;
            }
        };

        animationFrameRef.current = requestAnimationFrame(animate);

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [value, duration]);

    const formattedCount = count.toFixed(decimals);

    return (
        <span>
            {prefix}{formattedCount}{suffix}
        </span>
    );
}
