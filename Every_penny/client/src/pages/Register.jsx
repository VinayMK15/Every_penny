import { useState, useMemo } from 'react';
import { useAuth } from '../auth/useAuth.js';
import AnimatedBackground from '../components/ui/AnimatedBackground.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';

export default function Register() {
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password strength indicator
  const passwordStrength = useMemo(() => {
    if (!password) return { strength: 0, label: '', color: '' };
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;

    const levels = [
      { strength: 0, label: '', color: '' },
      { strength: 1, label: 'Weak', color: 'var(--danger)' },
      { strength: 2, label: 'Fair', color: 'var(--warning)' },
      { strength: 3, label: 'Good', color: 'var(--info)' },
      { strength: 4, label: 'Strong', color: 'var(--success)' },
      { strength: 5, label: 'Very Strong', color: 'var(--success)' }
    ];

    return levels[strength];
  }, [password]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Check if passwords match
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Check password strength
    if (passwordStrength.strength < 2) {
      setError('Please use a stronger password');
      setLoading(false);
      return;
    }

    try {
      await register({ email, password, name });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 'var(--space-4)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <AnimatedBackground />

      <div
        className="card-glass animate-fadeIn"
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: 'var(--space-8)',
          position: 'relative',
          zIndex: 1
        }}
      >
        {/* Logo & Title */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-6)' }}>
          <div style={{
            width: '64px',
            height: '64px',
            margin: '0 auto var(--space-4)',
            background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)',
            animation: 'scaleIn 0.5s var(--transition-base)'
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 17L12 22L22 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 12L12 17L22 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="gradient-text" style={{ margin: '0 0 var(--space-2) 0', fontSize: '2em' }}>
            EveryPenny
          </h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>
            Track every penny, build your wealth
          </p>
        </div>

        {/* Register Form */}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <h3 style={{ margin: 0, fontSize: '1.5rem', textAlign: 'center' }}>Create Account</h3>

          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: 'var(--danger)',
              padding: 'var(--space-3) var(--space-4)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.9rem',
              animation: 'fadeIn 0.3s var(--transition-base)'
            }}>
              {error}
            </div>
          )}

          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--space-2)',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-secondary)'
            }}>
              Full Name
            </label>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              disabled={loading}
              style={{ fontSize: '1rem' }}
            />
          </div>

          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--space-2)',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-secondary)'
            }}>
              Email Address
            </label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              style={{ fontSize: '1rem' }}
            />
          </div>

          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--space-2)',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-secondary)'
            }}>
              Password
            </label>
            <input
              type="password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              style={{ fontSize: '1rem' }}
            />

            {/* Password Strength Indicator */}
            {password && (
              <div style={{ marginTop: 'var(--space-2)' }}>
                <div style={{
                  display: 'flex',
                  gap: 'var(--space-1)',
                  marginBottom: 'var(--space-1)'
                }}>
                  {[1, 2, 3, 4, 5].map((level) => (
                    <div
                      key={level}
                      style={{
                        flex: 1,
                        height: '4px',
                        borderRadius: 'var(--radius-full)',
                        background: level <= passwordStrength.strength
                          ? passwordStrength.color
                          : 'var(--border-default)',
                        transition: 'all var(--transition-base)'
                      }}
                    />
                  ))}
                </div>
                {passwordStrength.label && (
                  <p style={{
                    margin: 0,
                    fontSize: '0.8rem',
                    color: passwordStrength.color,
                    fontWeight: 500
                  }}>
                    {passwordStrength.label}
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--space-2)',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--text-secondary)'
            }}>
              Confirm Password
            </label>
            <input
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              style={{ fontSize: '1rem' }}
            />
            {confirmPassword && password !== confirmPassword && (
              <p style={{
                margin: 'var(--space-2) 0 0 0',
                fontSize: '0.8rem',
                color: 'var(--danger)'
              }}>
                Passwords do not match
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              marginTop: 'var(--space-2)',
              padding: '14px',
              fontSize: '1rem',
              fontWeight: 600
            }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <LoadingSpinner size="sm" color="white" />
                Creating account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        {/* Divider */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          margin: 'var(--space-6) 0'
        }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
          <span style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>OR</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }}></div>
        </div>

        {/* Login Link */}
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>
            Already have an account?{' '}
            <a
              href="/login"
              style={{
                color: 'var(--primary)',
                fontWeight: 600,
                transition: 'color var(--transition-fast)'
              }}
            >
              Sign In
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}