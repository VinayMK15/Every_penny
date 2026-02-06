import { useEffect, useRef } from 'react';

/**
 * AnimatedBackground - Animated gradient orbs background
 * Perfect for auth pages and hero sections
 */
export default function AnimatedBackground() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let animationFrameId;

        // Set canvas size
        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        // Orb class
        class Orb {
            constructor() {
                this.reset();
            }

            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.radius = Math.random() * 200 + 100;
                this.vx = (Math.random() - 0.5) * 0.3;
                this.vy = (Math.random() - 0.5) * 0.3;

                // Color palette from our design system
                const colors = [
                    'rgba(99, 102, 241, 0.15)',   // Primary purple
                    'rgba(34, 211, 238, 0.15)',   // Secondary blue
                    'rgba(16, 185, 129, 0.15)',   // Success green
                    'rgba(245, 158, 11, 0.15)',   // Warning orange
                ];
                this.color = colors[Math.floor(Math.random() * colors.length)];
            }

            draw() {
                const gradient = ctx.createRadialGradient(
                    this.x, this.y, 0,
                    this.x, this.y, this.radius
                );
                gradient.addColorStop(0, this.color);
                gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            update() {
                this.x += this.vx;
                this.y += this.vy;

                // Bounce off edges
                if (this.x < -this.radius || this.x > canvas.width + this.radius) {
                    this.vx *= -1;
                }
                if (this.y < -this.radius || this.y > canvas.height + this.radius) {
                    this.vy *= -1;
                }

                this.draw();
            }
        }

        // Create orbs
        const orbs = Array.from({ length: 5 }, () => new Orb());

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Apply blur filter
            ctx.filter = 'blur(60px)';

            orbs.forEach(orb => orb.update());

            animationFrameId = requestAnimationFrame(animate);
        };

        animate();

        // Cleanup
        return () => {
            window.removeEventListener('resize', resizeCanvas);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: -1,
                pointerEvents: 'none'
            }}
        />
    );
}
