/**
 * Authentication Module
 * Handles user authentication, token management, and route protection
 */

const AUTH = {
  TOKEN_KEY: 'authToken',
  USER_KEY: 'userData',

  /**
   * Save authentication token to localStorage
   * @param {string} token - Auth token from API
   */
  saveToken(token) {
    localStorage.setItem(this.TOKEN_KEY, token);
  },

  /**
   * Retrieve authentication token from localStorage
   * @returns {string|null} Token or null if not found
   */
  getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  },

  /**
   * Check if user is authenticated
   * @returns {boolean} True if token exists
   */
  isAuthenticated() {
    return !!this.getToken();
  },

  /**
   * Save user data to localStorage
   * @param {object} userData - User information
   */
  saveUserData(userData) {
    localStorage.setItem(this.USER_KEY, JSON.stringify(userData));
  },

  /**
   * Retrieve user data from localStorage
   * @returns {object|null} User data or null
   */
  getUserData() {
    const data = localStorage.getItem(this.USER_KEY);
    return data ? JSON.parse(data) : null;
  },

  /**
   * Clear all authentication data (logout)
   */
  clearAuth() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  },

  /**
   * Logout and redirect to login page
   */
  logout() {
    this.clearAuth();
    window.location.href = 'auth-login.html';
  },

  /**
   * Route protection - redirect to login if not authenticated
   * Call this function at the beginning of protected pages
   */
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'auth-login.html';
      return false;
    }
    return true;
  },

  /**
   * Redirect to dashboard if already authenticated
   * Use this on the login page
   */
  redirectIfAuthenticated() {
    if (this.isAuthenticated()) {
      window.location.href = 'index.html';
      return true;
    }
    return false;
  },

  /**
   * Check if authenticated with simple token presence check.
   * Real validation happens via API auto-logout on 401/403.
   * @returns {boolean} true if token exists
   */
  checkAuth() {
    if (!this.isAuthenticated()) {
      window.location.replace('auth-login.html');
      return false;
    }
    return true;
  },

  /**
   * Handle login form submission
   * @param {Event} event - Form submit event
   * @param {APIClient} apiClient - API client instance
   */
  async handleLogin(event, apiClient) {
    event.preventDefault();

    const form = event.target;
    const username = form.querySelector('input[name="username"], input[type="text"], input[type="email"]').value;
    const password = form.querySelector('input[name="password"], input[type="password"]').value;
    const errorElement = form.querySelector('.error-message') || this.createErrorElement(form);
    const submitButton = form.querySelector('button[type="submit"]');

    // Clear previous errors
    errorElement.textContent = '';
    errorElement.style.display = 'none';

    // Disable submit button
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Logging in...';
    }

    try {
      const response = await apiClient.login(username, password);

      // Save token and user data
      if (response.data && response.data.token) {
        this.saveToken(response.data.token);

        // Save user data if available
        if (response.data.user) {
          this.saveUserData(response.data.user);
        }

        // Redirect to dashboard
        window.location.href = 'index.html';
      } else {
        throw new Error('Invalid response format from server');
      }
    } catch (error) {
      // Display error message
      const message = error.message || 'Login failed. Please check your credentials.';
      errorElement.textContent = message;
      errorElement.style.display = 'block';

      // Re-enable submit button
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = 'Sign In';
      }
    }
  },

  /**
   * Create error message element if it doesn't exist
   * @param {HTMLElement} form - Form element
   * @returns {HTMLElement} Error message element
   */
  createErrorElement(form) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'alert alert-danger error-message';
    errorDiv.style.display = 'none';
    errorDiv.setAttribute('role', 'alert');

    // Insert before submit button
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.parentNode.insertBefore(errorDiv, submitButton);
    } else {
      form.appendChild(errorDiv);
    }

    return errorDiv;
  }
};
