import { useState, useCallback, useEffect } from 'react';
import { http } from '../services/http.js';
import { handleApiError, logError } from '../utils/errorHandler.js';

/**
 * Custom hook for managing categories
 * @returns {Object} Categories state and management functions
 */
export function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Load all categories
   */
  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await http.get('/api/categories');
      setCategories(response.data);
    } catch (err) {
      setCategories([]);
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'loadCategories');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Create a new category
   * @param {Object} categoryData - Category data
   */
  const createCategory = useCallback(async (categoryData) => {
    try {
      const response = await http.post('/api/categories', categoryData);
      await loadCategories();
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'createCategory');
      return { success: false, error: errorMessage };
    }
  }, [loadCategories]);

  /**
   * Update an existing category
   * @param {string} id - Category ID
   * @param {Object} categoryData - Updated category data
   */
  const updateCategory = useCallback(async (id, categoryData) => {
    try {
      const response = await http.put(`/api/categories/${id}`, categoryData);
      await loadCategories();
      return { success: true, data: response.data };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'updateCategory');
      return { success: false, error: errorMessage };
    }
  }, [loadCategories]);

  /**
   * Delete a category
   * @param {string} id - Category ID
   */
  const deleteCategory = useCallback(async (id) => {
    try {
      await http.delete(`/api/categories/${id}`);
      await loadCategories();
      return { success: true };
    } catch (err) {
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      logError(err, 'deleteCategory');
      return { success: false, error: errorMessage };
    }
  }, [loadCategories]);

  // Load categories on mount
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  return {
    // State
    categories,
    loading,
    error,
    
    // Functions
    loadCategories,
    createCategory,
    updateCategory,
    deleteCategory
  };
}