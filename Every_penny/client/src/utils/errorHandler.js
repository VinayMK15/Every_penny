/**
 * Standardized error handling utility
 */

/**
 * Handle API errors and return a user-friendly message
 * @param {Error} error - The error object
 * @returns {string} User-friendly error message
 */
export function handleApiError(error) {
  // Network error
  if (!error.response) {
    return 'Network error. Please check your connection and try again.';
  }
  
  // Server error responses
  const { status, data } = error.response;
  
  // Specific error messages from backend
  if (data?.error) {
    return data.error;
  }
  
  // HTTP status code based messages
  switch (status) {
    case 400:
      return 'Bad request. Please check your input and try again.';
    case 401:
      return 'Unauthorized. Please log in again.';
    case 403:
      return 'Access forbidden. You do not have permission to perform this action.';
    case 404:
      return 'Resource not found.';
    case 409:
      return 'Conflict. This item may already exist.';
    case 500:
      return 'Server error. Please try again later.';
    case 502:
    case 503:
      return 'Service unavailable. Please try again later.';
    default:
      return 'An unexpected error occurred. Please try again.';
  }
}

/**
 * Handle form validation errors
 * @param {Object} error - The validation error object
 * @returns {Object} Formatted validation errors
 */
export function handleValidationError(error) {
  const errors = {};
  
  if (error.response?.data?.errors) {
    // Handle express-validator style errors
    error.response.data.errors.forEach((err) => {
      errors[err.param] = err.msg;
    });
  } else if (error.response?.data?.message) {
    // Handle single message errors
    errors.general = error.response.data.message;
  }
  
  return errors;
}

/**
 * Log error for debugging (in development)
 * @param {Error} error - The error object
 * @param {string} context - Context where error occurred
 */
export function logError(error, context = '') {
  // For Vite projects, use import.meta.env
  if (import.meta.env?.MODE === 'development') {
    console.error(`[Error in ${context}]:`, error);
  }
}

/**
 * Create a standardized error response
 * @param {string} message - Error message
 * @param {number} status - HTTP status code
 * @param {Object} data - Additional error data
 * @returns {Object} Standardized error response
 */
export function createErrorResponse(message, status = 500, data = {}) {
  return {
    success: false,
    error: message,
    status,
    ...data
  };
}

/**
 * Create a standardized success response
 * @param {any} data - Response data
 * @param {string} message - Success message
 * @returns {Object} Standardized success response
 */
export function createSuccessResponse(data = null, message = 'Success') {
  return {
    success: true,
    message,
    data
  };
}