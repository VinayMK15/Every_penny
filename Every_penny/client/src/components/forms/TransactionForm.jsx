import { useState, useEffect } from 'react';
import { http } from '../../services/http.js';
import { useAuth } from '../../auth/useAuth.js';
import { triggerBalanceRefresh } from '../../hooks/useBalanceRefresh.js';
import { Button } from '../../components/ui';
import { Input } from '../../components/ui';
import { Select } from '../../components/ui';
import { Modal } from '../../components/ui';
import { handleApiError, logError } from '../../utils/errorHandler.js';
import { getCurrencySymbol } from '../../utils/format.js';

/**
 * Transaction Form Component
 * Allows users to add new income/expense transactions
 * 
 * @param {Object} props - Component properties
 * @param {Function} props.onClose - Callback function to close the form
 * @param {Function} props.onSuccess - Callback function when transaction is successfully added
 * @param {string} props.initialType - Initial transaction type ('Income' or 'Expense')
 */
export default function TransactionForm({ onClose, onSuccess, initialType = 'Expense' }) {
  const { user } = useAuth();
  // State for available categories
  const [categories, setCategories] = useState([]);

  // State for form data
  const [formData, setFormData] = useState({
    note: '',
    amount: '',
    category: '',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0], // Yesterday's date
    type: initialType
  });

  // State for form validation errors
  const [errors, setErrors] = useState({});

  // State for form submission status
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for custom category
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');


  /**
   * Load available categories on component mount
   */
  useEffect(() => {
    http.get('/api/categories')
      .then((r) => setCategories(r.data))
      .catch((err) => {
        logError(err, 'loadCategories');
        setCategories([]);
      });
  }, []);

  /**
   * Validate form data before submission
   * @returns {boolean} True if form is valid, false otherwise
   */
  const validate = () => {
    const newErrors = {};

    // Validate transaction name
    const trimmedNote = formData.note.trim();
    if (!trimmedNote) {
      newErrors.note = 'Transaction name is required';
    } else if (trimmedNote.length < 3 || trimmedNote.length > 50) {
      newErrors.note = 'Name must be between 3 and 50 characters';
    }

    // Validate amount
    if (!formData.amount || Number(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    }

    // Validate category
    if (!formData.category && !isCustomCategory) {
      newErrors.category = 'Category is required';
    }
    if (isCustomCategory && !customCategoryName.trim()) {
      newErrors.category = 'Category name is required';
    }

    // Validate date
    if (!formData.date) {
      newErrors.date = 'Date is required';
    } else {
      const selectedDate = new Date(formData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate > today) {
        newErrors.date = 'Date cannot be in the future';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form field changes
   * @param {string} field - Field name to update
   * @param {any} value - New value for the field
   */
  const handleChange = (field, value) => {
    if (field === 'category' && value === 'custom') {
      setIsCustomCategory(true);
      setFormData(prev => ({ ...prev, category: '' }));
    } else if (field === 'category') {
      setIsCustomCategory(false);
      setFormData(prev => ({ ...prev, [field]: value }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  /**
   * Handle form submission
   * @param {Event} e - Form submit event
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      let finalCategory = formData.category;

      // Create custom category if needed
      if (isCustomCategory) {
        try {
          const catRes = await http.post('/api/categories', {
            name: customCategoryName.trim(),
            type: formData.type === 'Income' || formData.type === 'Expense' ? 'Both' : 'Both' // Simplified
          });
          finalCategory = catRes.data._id;
        } catch (catErr) {
          console.error("Failed to create category", catErr);
          throw new Error("Failed to create custom category");
        }
      }

      const payload = {
        note: formData.note.trim(),
        amount: Number(formData.amount),
        category: finalCategory,
        date: formData.date,
        type: formData.type
      };

      await http.post('/api/transactions', payload);

      // Trigger balance refresh in other components
      triggerBalanceRefresh();

      // Show success message
      if (onSuccess) onSuccess('Transaction added successfully!');
      if (onClose) onClose();
    } catch (error) {
      const errorMessage = handleApiError(error);
      setErrors({ submit: errorMessage });
      logError(error, 'addTransaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Get appropriate emoji icon for a category
   * @param {string} categoryName - Name of the category
   * @returns {string} Emoji icon for the category
   */
  const getCategoryIcon = (categoryName) => {
    const icons = {
      'Food': '🍔',
      'Dining Out': '🍽️',
      'Groceries': '🍎',
      'Transport': '🚗',
      'Shopping': '🛒',
      'Entertainment': '🎬',
      'Bills': '📄',
      'Utilities': '💡',
      'Housing': '🏠',
      'Rent': '🏠',
      'Health': '💊',
      'Education': '📚',
      'Subscriptions': '🔄',
      'Personal Care': '🧴',
      'Travel': '✈️',
      'Gifts': '🎁',
      'Salary': '💰',
      'Freelance': '💻',
      'Business': '💼',
      'Passive Income': '📈',
      'Investment': '🏦',
      'Other': '📌'
    };
    return icons[categoryName] || '📌';
  };

  return (
    <Modal title={`Add ${formData.type}`} onClose={onClose} maxWidth={400}>
      {/* Error Message */}
      {errors.submit && (
        <div style={{
          marginBottom: 16,
          border: '1px solid #f59e0b',
          color: '#f59e0b',
          padding: '10px 14px',
          borderRadius: 8,
          background: 'rgba(245, 158, 11, 0.1)'
        }}>
          {errors.submit}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20
      }}>
        {/* Type Toggle Removed */}

        {/* Form Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Transaction Name */}
          <Input
            label="Transaction Name"
            value={formData.note}
            onChange={(e) => handleChange('note', e.target.value)}
            error={errors.note}
            placeholder="Enter transaction name"
          />

          {/* Amount */}
          <Input
            label="Amount"
            type="number"
            value={formData.amount}
            onChange={(e) => handleChange('amount', e.target.value)}
            error={errors.amount}
            placeholder="0.00"
            startAdornment={getCurrencySymbol(user?.currency)}
          />

          {/* Category */}
          <Select
            label="Category"
            value={isCustomCategory ? 'custom' : formData.category}
            onChange={(e) => handleChange('category', e.target.value)}
            error={errors.category}
          >
            <option value="">Select Category</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {getCategoryIcon(c.name)} {c.name}
              </option>
            ))}
            <option value="custom" style={{ fontWeight: 'bold' }}>+ Add Custom Category</option>
          </Select>

          {isCustomCategory && (
            <Input
              label="Custom Category Name"
              value={customCategoryName}
              onChange={(e) => setCustomCategoryName(e.target.value)}
              placeholder="Ex. Gym, Rent"
              autoFocus
            />
          )}

          {/* Date */}
          <Input
            label="Date"
            type="date"
            value={formData.date}
            onChange={(e) => handleChange('date', e.target.value)}
            error={errors.date}
            max={new Date().toISOString().split('T')[0]}
          />
        </div>

        {/* Buttons */}
        <div style={{
          display: 'flex',
          gap: 10,
          marginTop: 8
        }}>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            style={{ flex: 1 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            style={{ flex: 1 }}
          >
            {isSubmitting ? 'Adding...' : 'Add Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}