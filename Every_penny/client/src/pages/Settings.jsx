import { useState, useEffect } from 'react';
import { useAuth } from '../auth/useAuth.js';
import { http } from '../services/http.js';
import { useCategories } from '../hooks/useCategories.js';
import { Button, Card, Input, Select, Modal, Textarea } from '../components/ui';
import { getCurrencySymbol } from '../utils/format.js';
import { getCategoryIcon, ICON_KEYS } from '../utils/icons.jsx';

export default function Settings() {
  const { user, logout, updateUser } = useAuth();
  const { categories, createCategory, updateCategory, deleteCategory, loadCategories } = useCategories();

  const [activeTab, setActiveTab] = useState('profile');
  const [loading, setLoading] = useState(false);

  // --- Theme State ---
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  useEffect(() => {
    if (theme === 'light') document.documentElement.classList.add('light');
    else document.documentElement.classList.remove('light');
    localStorage.setItem('theme', theme);
  }, [theme]);

  // --- Profile State ---
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    dob: user?.dob || '',
    gender: user?.gender || '',
    phone: user?.phone || '',
    address: user?.address || '',
    country: user?.country || '',
  });

  // --- Preferences State ---
  const [prefForm, setPrefForm] = useState({
    currency: user?.currency || 'USD',
    initialBalance: user?.initialBalance || 0
  });

  // --- Categories State ---
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', type: 'Expense', icon: '🏷️' });
  const [showDeleteCat, setShowDeleteCat] = useState(null);

  // --- Account State ---
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // --- Handlers: Profile ---
  const handleProfileUpdate = async () => {
    setLoading(true);
    try {
      await http.put('/api/auth/profile', profileForm);
      updateUser(profileForm);
      alert('Profile updated successfully');
    } catch (e) {
      alert('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers: Preferences ---
  const handlePrefUpdate = async () => {
    setLoading(true);
    try {
      await http.put('/api/auth/profile', { ...profileForm, ...prefForm }); // Updating profile with new prefs
      updateUser(prefForm);
      alert('Preferences saved');
    } catch (e) {
      alert('Failed to update preferences');
    } finally {
      setLoading(false);
    }
  };

  // --- Handlers: Categories ---
  const openCatModal = (cat = null) => {
    if (cat) {
      setEditingCat(cat);
      setCatForm({ name: cat.name, type: cat.type, icon: cat.icon || 'Other' });
    } else {
      setEditingCat(null);
      setCatForm({ name: '', type: 'Expense', icon: 'Other' });
    }
    setShowCatModal(true);
  };

  const saveCategory = async () => {
    if (!catForm.name) return;
    try {
      if (editingCat) {
        await updateCategory(editingCat._id, catForm);
      } else {
        await createCategory(catForm);
      }
      setShowCatModal(false);
    } catch (e) {
      alert('Failed to save category');
    }
  };

  const removeCategory = async () => {
    if (!showDeleteCat) return;
    try {
      await deleteCategory(showDeleteCat);
      setShowDeleteCat(null);
    } catch (e) {
      alert('Failed to delete category');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'preferences', label: 'Preferences', icon: '⚙️' },
    { id: 'categories', label: 'Categories', icon: '🏷️' },
    { id: 'account', label: 'Account', icon: '🔒' }
  ];

  return (
    <div style={{ paddingBottom: 40, maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 32 }}>Settings</h1>

      {/* Tab Navigation */}
      <div style={{
        marginBottom: 32,
        borderBottom: '1px solid var(--border-default)'
      }}>
        <div style={{
          display: 'flex',
          gap: 4,
          position: 'relative'
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '12px 24px',
                fontSize: '0.9375rem',
                fontWeight: 500,
                color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                cursor: 'pointer',
                position: 'relative',
                transition: 'color 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <span style={{ fontSize: '1.25rem' }}>{tab.icon}</span>
              {tab.label}
              {activeTab === tab.id && (
                <div style={{
                  position: 'absolute',
                  bottom: -1,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: 'var(--primary)',
                  borderRadius: '3px 3px 0 0',
                  animation: 'fadeIn 0.2s'
                }} />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* --- PROFILE TAB --- */}
      {activeTab === 'profile' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <Card className="card-glass" style={{ padding: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <div style={{
                  width: 80, height: 80, borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--primary), var(--accent))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '2.5rem', fontWeight: 700, color: 'white',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                  {profileForm.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.75rem' }}>{profileForm.name}</h2>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{profileForm.email}</p>
                </div>
              </div>
              <Button onClick={handleProfileUpdate} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>

            {/* Form Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
              <Input
                label="Full Name"
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
              />
              <Input
                label="Email Address"
                value={profileForm.email}
                disabled
              />
              <Input
                label="Phone Number"
                value={profileForm.phone}
                onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
              <Input
                label="Birthday"
                type="date"
                value={profileForm.dob ? profileForm.dob.split('T')[0] : ''}
                onChange={e => setProfileForm({ ...profileForm, dob: e.target.value })}
              />
              <Select
                label="Gender"
                value={profileForm.gender}
                onChange={e => setProfileForm({ ...profileForm, gender: e.target.value })}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
              <Input
                label="Country"
                value={profileForm.country}
                onChange={e => setProfileForm({ ...profileForm, country: e.target.value })}
              />
              <div style={{ gridColumn: '1/-1' }}>
                <Textarea
                  label="Address"
                  value={profileForm.address}
                  onChange={e => setProfileForm({ ...profileForm, address: e.target.value })}
                  rows={3}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* --- PREFERENCES TAB --- */}
      {activeTab === 'preferences' && (
        <div style={{ display: 'grid', gap: 24, animation: 'fadeIn 0.3s' }}>
          {/* Theme */}
          <Card className="card-glass">
            <h3 style={{ marginBottom: 20 }}>Appearance</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
              <div
                onClick={() => setTheme('dark')}
                style={{
                  padding: 24, borderRadius: 16, cursor: 'pointer',
                  border: theme === 'dark' ? '2px solid var(--primary)' : '2px solid rgba(255,255,255,0.1)',
                  background: theme === 'dark' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255,255,255,0.05)',
                  transition: 'all 0.2s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🌙</div>
                <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>Dark Mode</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 4 }}>Easy on the eyes</div>
              </div>
              <div
                onClick={() => setTheme('light')}
                style={{
                  padding: 24, borderRadius: 16, cursor: 'pointer',
                  border: theme === 'light' ? '2px solid var(--primary)' : '2px solid rgba(255,255,255,0.1)',
                  background: '#f3f4f6', color: '#1f2937',
                  transition: 'all 0.2s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>☀️</div>
                <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>Light Mode</div>
                <div style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: 4 }}>Bright and clear</div>
              </div>
            </div>
          </Card>

          {/* Financials */}
          <Card className="card-glass">
            <h3 style={{ marginBottom: 24 }}>Financial Defaults</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 24 }}>
              <Select
                label="Currency"
                value={prefForm.currency}
                onChange={e => setPrefForm({ ...prefForm, currency: e.target.value })}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
                <option value="JPY">JPY (¥)</option>
              </Select>
              <Input
                label="Initial Balance"
                type="number"
                value={prefForm.initialBalance}
                onChange={e => setPrefForm({ ...prefForm, initialBalance: e.target.value })}
                startAdornment={getCurrencySymbol(prefForm.currency)}
              />
            </div>
            <div style={{ marginTop: 24, textAlign: 'right' }}>
              <Button onClick={handlePrefUpdate}>Save Preferences</Button>
            </div>
          </Card>
        </div>
      )}

      {/* --- CATEGORIES TAB --- */}
      {activeTab === 'categories' && (
        <div style={{ animation: 'fadeIn 0.3s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h3>Your Categories</h3>
            <Button onClick={() => openCatModal(null)}>+ Add Category</Button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
            {categories.map(cat => (
              <Card key={cat._id} className="card-glass card-hover" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: 20, border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{
                  width: 48, height: 48,
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.05))',
                  borderRadius: 12,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--primary)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }}>
                  {getCategoryIcon(cat.icon || cat.name)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: 4 }}>{cat.name}</div>
                  <div style={{
                    fontSize: '0.7rem',
                    color: cat.type === 'Income' ? 'var(--success)' : 'var(--text-secondary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    fontWeight: 600
                  }}>
                    {cat.type}
                  </div>
                </div>
                {!cat.isDefault && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <button
                      style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6, padding: 4, transition: 'opacity 0.2s', ':hover': { opacity: 1 } }}
                      onClick={() => openCatModal(cat)}
                      title="Edit"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button
                      style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', opacity: 0.6, padding: 4, transition: 'opacity 0.2s', ':hover': { opacity: 1 } }}
                      onClick={() => setShowDeleteCat(cat._id)}
                      title="Delete"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                    </button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'account' && (
        <Card className="card-glass" style={{ animation: 'fadeIn 0.3s', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <h3 style={{ color: 'var(--danger)', marginBottom: 8 }}>Danger Zone</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
            Logging out will end your current session. You will need to sign in again to access your account.
          </p>
          <Button variant="danger" onClick={() => setShowLogoutConfirm(true)}>
            Log Out of Account
          </Button>
        </Card>
      )}

      {/* --- MODALS --- */}

      {/* Category Modal */}
      {showCatModal && (
        <Modal
          title={editingCat ? 'Edit Category' : 'New Category'}
          onClose={() => setShowCatModal(false)}
          maxWidth={400}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label="Name"
              value={catForm.name}
              onChange={e => setCatForm({ ...catForm, name: e.target.value })}
              autoFocus
            />

            <Select
              label="Type"
              value={catForm.type}
              onChange={e => setCatForm({ ...catForm, type: e.target.value })}
            >
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
              <option value="Both">Both</option>
            </Select>

            <div>
              <label style={{ display: 'block', marginBottom: 12, fontSize: '0.875rem', fontWeight: 500 }}>Select Icon</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
                {ICON_KEYS.map(iconKey => (
                  <div
                    key={iconKey}
                    onClick={() => setCatForm({ ...catForm, icon: iconKey })}
                    style={{
                      width: 44, height: 44,
                      borderRadius: 12,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: catForm.icon === iconKey ? 'var(--primary)' : 'var(--bg-elevated)',
                      color: catForm.icon === iconKey ? 'white' : 'var(--text-primary)',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: catForm.icon === iconKey ? '2px solid var(--primary)' : '1px solid var(--border-subtle)'
                    }}
                    title={iconKey}
                  >
                    {getCategoryIcon(iconKey)}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <Button variant="secondary" onClick={() => setShowCatModal(false)}>Cancel</Button>
              <Button onClick={saveCategory}>Save</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Category Confirm */}
      {showDeleteCat && (
        <Modal
          title="Delete Category?"
          onClose={() => setShowDeleteCat(null)}
          maxWidth={400}
        >
          <p>Are you sure? This action cannot be undone.</p>
          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <Button variant="secondary" onClick={() => setShowDeleteCat(null)}>Cancel</Button>
            <Button variant="danger" onClick={removeCategory}>Delete</Button>
          </div>
        </Modal>
      )}

      {/* Logout Confirm */}
      {showLogoutConfirm && (
        <Modal
          title="Log Out"
          onClose={() => setShowLogoutConfirm(false)}
          maxWidth={400}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>👋</div>
            <h3 style={{ marginTop: 0 }}>See you soon!</h3>

            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid var(--danger)',
              color: 'var(--danger)',
              padding: 12,
              borderRadius: 8,
              marginBottom: 20,
              fontSize: '0.875rem',
              textAlign: 'left'
            }}>
              ⚠️ You will be returned to the login screen.
            </div>

            <p style={{ marginBottom: 24 }}>Are you sure you want to log out?</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              <Button variant="secondary" onClick={() => setShowLogoutConfirm(false)}>Cancel</Button>
              <Button variant="danger" onClick={logout}>Confirm</Button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}