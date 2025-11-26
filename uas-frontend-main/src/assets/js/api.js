/**
 * API Configuration
 * Base URL for the Django REST Framework API server
 */
const API_CONFIG = window.API_CONFIG || {
  baseURL: 'http://127.0.0.1:8000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
};
window.API_CONFIG = API_CONFIG;

/**
 * API Client for Library Management System
 * Provides methods to interact with the backend API
 */
class APIClient {
  constructor(config = API_CONFIG) {
    this.baseURL = config.baseURL;
    this.timeout = config.timeout;
    this.defaultHeaders = config.headers;
  }

  /**
   * Get authorization header with token
   */
  getAuthHeaders() {
    const token = localStorage.getItem('authToken');
    return {
      ...this.defaultHeaders,
      ...(token ? { 'Authorization': `Token ${token}` } : {})
    };
  }

  /**
   * Generic fetch wrapper with error handling
   * @param {string} endpoint - API endpoint (without base URL)
   * @param {object} options - Fetch options
   * @returns {Promise} Response data
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...(options.headers || {})
      }
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      // Handle non-JSON responses (e.g., 204 No Content)
      if (response.status === 204) {
        return { success: true };
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        // If JSON parsing fails, throw a generic error
        throw {
          status: response.status,
          message: `Server returned ${response.status}: ${response.statusText}`,
          data: null
        };
      }

      if (!response.ok) {
        const errorMessage = this.getErrorMessage(response.status, data);
        // Auto-logout on auth failure (401/403) except on login endpoint
        if ((response.status === 401 || response.status === 403) &&
          typeof AUTH !== 'undefined' && !endpoint.startsWith('/api/auth/login')) {
          AUTH.clearAuth();
          if (!window.location.pathname.endsWith('auth-login.html')) {
            window.location.replace('auth-login.html');
          }
        }
        throw {
          status: response.status,
          message: errorMessage,
          data: data
        };
      }

      return data;
    } catch (error) {
      // If error already has status, it's our custom error
      if (error.status) {
        throw error;
      }

      // Handle timeout
      if (error.name === 'AbortError') {
        throw {
          status: 0,
          message: 'Request timeout. Please try again.',
          originalError: error
        };
      }

      // Handle network errors
      throw {
        status: 0,
        message: 'Network error or server unavailable. Please check your connection.',
        originalError: error
      };
    }
  }

  /**
   * Get user-friendly error message based on status code
   * @param {number} status - HTTP status code
   * @param {object} data - Response data
   * @returns {string} Error message
   */
  getErrorMessage(status, data) {
    // Try to get message from response data
    const dataMessage = data?.data?.error || data?.message || data?.detail;

    switch (status) {
      case 400:
        return dataMessage || 'Invalid request. Please check your input.';
      case 401:
        return dataMessage || 'Authentication required. Please log in.';
      case 403:
        return dataMessage || 'You do not have permission to perform this action.';
      case 404:
        return dataMessage || 'The requested resource was not found.';
      case 409:
        return dataMessage || 'A conflict occurred. The resource may already exist.';
      case 422:
        return dataMessage || 'Validation failed. Please check your input.';
      case 429:
        return dataMessage || 'Too many requests. Please try again later.';
      case 500:
        return dataMessage || 'Internal server error. Please try again later.';
      case 502:
        return 'Bad gateway. The server is temporarily unavailable.';
      case 503:
        return 'Service unavailable. Please try again later.';
      case 504:
        return 'Gateway timeout. The server took too long to respond.';
      default:
        return dataMessage || `Request failed with status ${status}`;
    }
  }

  /**
   * GET request
   */
  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  /**
   * POST request
   */
  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * PUT request
   */
  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  /**
   * PATCH request
   */
  async patch(endpoint, data) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  /**
   * DELETE request
   */
  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // Authentication endpoints
  async login(username, password) {
    return this.post('/api/auth/login/', { username, password });
  }

  // Books endpoints
  async getBooks() {
    return this.get('/api/books/');
  }

  async getBook(id) {
    return this.get(`/api/books/${id}/`);
  }

  async createBook(bookData) {
    return this.post('/api/books/', bookData);
  }

  async updateBook(id, bookData) {
    return this.put(`/api/books/${id}/`, bookData);
  }

  async patchBook(id, bookData) {
    return this.patch(`/api/books/${id}/`, bookData);
  }

  async deleteBook(id) {
    return this.delete(`/api/books/${id}/`);
  }

  async borrowBook(bookId, memberId) {
    return this.post(`/api/books/${bookId}/borrow/`, { member_id: memberId });
  }

  async returnBook(bookId) {
    return this.post(`/api/books/${bookId}/return_book/`);
  }

  // Members endpoints
  async getMembers() {
    return this.get('/api/members/');
  }

  async getMember(id) {
    return this.get(`/api/members/${id}/`);
  }

  async createMember(memberData) {
    return this.post('/api/members/', memberData);
  }

  async updateMember(id, memberData) {
    return this.put(`/api/members/${id}/`, memberData);
  }

  async patchMember(id, memberData) {
    return this.patch(`/api/members/${id}/`, memberData);
  }

  async deleteMember(id) {
    return this.delete(`/api/members/${id}/`);
  }
}

// Create and export a singleton instance
const api = new APIClient();
