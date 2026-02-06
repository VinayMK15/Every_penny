import { useState, useCallback, useEffect } from 'react';
import { http } from '../services/http.js';
import { triggerBalanceRefresh } from './useBalanceRefresh.js';
import { handleApiError, logError } from '../utils/errorHandler.js';

/**
 * Custom hook for managing transactions
 * @param {Object} initialQuery - Initial query parameters
 * @returns {Object} Transactions state and management functions
 */
export function useTransactions(initialQuery = {}) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState({
    page: 1,
    limit: 10,
    sortBy: 'date',
    order: 'desc',
    search: '',
    category: '',
    type: '',
    startDate: '',
    endDate: '',
    ...initialQuery
  });

  /**
   * Load transactions based on current query
   */
  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await http.get('/api/transactions', { params: query });
      setItems(response.data.items || []);
      setTotal(response.data.total || 0);
    } catch (err) {
      setItems([]);
      setTotal(0);
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'loadTransactions');
    } finally {
      setLoading(false);
    }
  }, [query]);

  /**
   * Delete a transaction
   * @param {string} id - Transaction ID
   * @param {boolean} skipConfirm - Skip confirmation dialog
   */
  const deleteTransaction = useCallback(async (id, skipConfirm = false) => {
    if (!skipConfirm) {
      // Return transaction data for confirmation dialog
      return items.find(t => t._id === id);
    }
    
    try {
      await http.delete(`/api/transactions/${id}`);
      await loadTransactions();
      triggerBalanceRefresh();
      return { success: true };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'deleteTransaction');
      return { success: false, error: errorMessage };
    }
  }, [items, loadTransactions]);

  /**
   * Create a new transaction
   * @param {Object} transactionData - Transaction data
   */
  const createTransaction = useCallback(async (transactionData) => {
    try {
      const response = await http.post('/api/transactions', transactionData);
      await loadTransactions();
      triggerBalanceRefresh();
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'createTransaction');
      return { success: false, error: errorMessage };
    }
  }, [loadTransactions]);

  /**
   * Update an existing transaction
   * @param {string} id - Transaction ID
   * @param {Object} transactionData - Updated transaction data
   */
  const updateTransaction = useCallback(async (id, transactionData) => {
    try {
      const response = await http.put(`/api/transactions/${id}`, transactionData);
      await loadTransactions();
      triggerBalanceRefresh();
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'updateTransaction');
      return { success: false, error: errorMessage };
    }
  }, [loadTransactions]);

  // Load transactions when query changes
  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  return {
    // State
    items,
    total,
    loading,
    error,
    query,
    
    // Functions
    setQuery,
    loadTransactions,
    deleteTransaction,
    createTransaction,
    updateTransaction
  };
}