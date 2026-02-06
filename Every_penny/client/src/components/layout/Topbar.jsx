import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { Button, ThemeToggle } from '../ui';
import { formatAmount } from '../../utils/format.js';

export default function Topbar({ currentBalance }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const isReportsPage = location.pathname === '/app/reports';

  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Profile menu state
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleSearch = () => {
    const searchParams = new URLSearchParams();
    if (searchTerm) {
      searchParams.append('search', searchTerm);
    }
    const queryString = searchParams.toString();
    navigate(`/app/transactions${queryString ? `?${queryString}` : ''}`);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name[0].toUpperCase();
  };

  // Close profile menu on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfileMenu && !event.target.closest('.profile-menu-container')) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfileMenu]);

  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="topbar">
        <div className="left">
          {/* Breadcrumbs or Page Title could go here */}
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, opacity: 0.9 }}>
            {getPageTitle(location.pathname)}
          </h2>
        </div>

        <div className="center">
          {!isReportsPage && (
            <div className="search-bar-container">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                placeholder="Search transaction history..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>
          )}
        </div>

        <div className="right">
          {/* Theme Toggle */}
          <div className="hidden-mobile">
            <ThemeToggle />
          </div>

          {/* Balance */}
          <div className="balance-display" style={{ color: currentBalance >= 0 ? '#10b981' : '#ef4444' }}>
            {formatAmount(currentBalance, user?.currency)}
          </div>

          {/* Profile Menu */}
          <div className="profile-menu-container">
            <button className="profile-btn" onClick={() => setShowProfileMenu(!showProfileMenu)}>
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} />
              ) : (
                <div className="avatar-initials">{getInitials(user?.name)}</div>
              )}
            </button>

            {showProfileMenu && (
              <div className="dropdown-menu">
                <div className="dropdown-item" onClick={() => { navigate('/app/settings'); setShowProfileMenu(false); }}>
                  <span>👤</span> Profile
                </div>
                <div className="dropdown-item" onClick={() => { toggleTheme(); setShowProfileMenu(false); }}>
                  <span>{theme === 'light' ? '🌙' : '☀️'}</span> {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                </div>
                <div className="dropdown-divider" />
                <div className="dropdown-item danger" onClick={() => { setShowProfileMenu(false); setShowLogoutModal(true); }}>
                  <span>🚪</span> Logout
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Logout</h3>
            <p>Are you sure you want to log out?</p>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setShowLogoutModal(false)}>Cancel</Button>
              <Button variant="danger" onClick={confirmLogout}>Logout</Button>
            </div>
          </div>
        </div>
      )}


    </>
  );
}

function getPageTitle(pathname) {
  if (pathname.includes('/dashboard') || pathname === '/app') return 'Dashboard';
  if (pathname.includes('/reports')) return 'Reports';
  if (pathname.includes('/transactions')) return 'Transaction History';
  if (pathname.includes('/budgets')) return 'Budgets & Recurring';
  if (pathname.includes('/settings')) return 'Settings';
  return 'EveryPenny';
}
