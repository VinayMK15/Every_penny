import { useState } from 'react';
import { useAuth } from '../../auth/useAuth.js';
import { http } from '../../services/http.js';

export default function InitialBalanceModal({ onClose }) {
  const { user, updateUser } = useAuth();
  const [initialBalance, setInitialBalance] = useState(user?.initialBalance || 0);
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate input
    if (initialBalance === '' || isNaN(initialBalance)) {
      setError('Please enter a valid balance');
      setLoading(false);
      return;
    }

    try {
      // Update both initial balance and currency
      await http.put('/api/auth/profile', { initialBalance, currency });
      updateUser({ initialBalance, currency, hasSetInitialBalance: true }); // Assume true after setting
      // Close the modal instead of reloading the page
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile');
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000
    }}>
      <div className="card" style={{
        maxWidth: '400px',
        width: '90%',
        padding: '24px',
        position: 'relative'
      }}>
        <h2 style={{ marginBottom: '16px' }}>Set Your Profile</h2>
        <p style={{ marginBottom: '24px' }}>
          Please enter your initial account balance and select your preferred currency.
          These can only be set once after registration.
        </p>

        {error && (
          <div style={{
            color: 'tomato',
            marginBottom: '16px',
            padding: '8px',
            backgroundColor: 'rgba(255, 0, 0, 0.1)',
            borderRadius: '4px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
              Initial Balance
            </label>
            <input
              type="number"
              value={initialBalance}
              onChange={(e) => setInitialBalance(parseFloat(e.target.value) || 0)}
              style={{ width: '100%', padding: '8px' }}
              step="0.01"
              min="0"
              required
              disabled={loading}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
              disabled={loading}
            >
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="INR">INR - Indian Rupee</option>
              <option value="JPY">JPY - Japanese Yen</option>
              <option value="CAD">CAD - Canadian Dollar</option>
              <option value="AUD">AUD - Australian Dollar</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn"
              onClick={onClose}
              disabled={loading}
              title="Setting initial balance and currency is recommended for accurate tracking"
            >
              Skip (Not Recommended)
            </button>
            <button
              className="btn"
              type="submit"
              style={{ background: 'var(--accent)', color: 'white' }}
              disabled={loading}
            >
              {loading ? 'Saving...' : 'Set Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}