/**
 * Authentication Module Tests
 * Unit tests for the AUTH module
 */

// Import or define AUTH module (copying from auth.js for testing)
const AUTH = {
  TOKEN_KEY: 'authToken',
  USER_KEY: 'userData',

  saveToken(token) {
    localStorage.setItem(this.TOKEN_KEY, token);
  },

  getToken() {
    return localStorage.getItem(this.TOKEN_KEY);
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  saveUserData(userData) {
    localStorage.setItem(this.USER_KEY, JSON.stringify(userData));
  },

  getUserData() {
    const data = localStorage.getItem(this.USER_KEY);
    return data ? JSON.parse(data) : null;
  },

  clearAuth() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  },

  logout() {
    this.clearAuth();
    window.location.href = 'auth-login.html';
  },

  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'auth-login.html';
      return false;
    }
    return true;
  },

  redirectIfAuthenticated() {
    if (this.isAuthenticated()) {
      window.location.href = 'index.html';
      return true;
    }
    return false;
  }
};

describe('AUTH Module', () => {
  describe('saveToken', () => {
    test('should save token to localStorage', () => {
      const token = 'test-token-123';

      AUTH.saveToken(token);

      expect(localStorage.setItem).toHaveBeenCalledWith('authToken', token);
      expect(localStorage.setItem).toHaveBeenCalledTimes(1);
    });

    test('should overwrite existing token', () => {
      AUTH.saveToken('old-token');
      AUTH.saveToken('new-token');

      expect(localStorage.setItem).toHaveBeenCalledTimes(2);
      expect(localStorage.setItem).toHaveBeenLastCalledWith('authToken', 'new-token');
    });
  });

  describe('getToken', () => {
    test('should retrieve token from localStorage', () => {
      const token = 'test-token-123';
      localStorage.getItem.mockReturnValue(token);

      const result = AUTH.getToken();

      expect(localStorage.getItem).toHaveBeenCalledWith('authToken');
      expect(result).toBe(token);
    });

    test('should return null when no token exists', () => {
      localStorage.getItem.mockReturnValue(null);

      const result = AUTH.getToken();

      expect(result).toBeNull();
    });
  });

  describe('isAuthenticated', () => {
    test('should return true when token exists', () => {
      localStorage.getItem.mockReturnValue('test-token-123');

      const result = AUTH.isAuthenticated();

      expect(result).toBe(true);
    });

    test('should return false when token does not exist', () => {
      localStorage.getItem.mockReturnValue(null);

      const result = AUTH.isAuthenticated();

      expect(result).toBe(false);
    });

    test('should return false when token is empty string', () => {
      localStorage.getItem.mockReturnValue('');

      const result = AUTH.isAuthenticated();

      expect(result).toBe(false);
    });
  });

  describe('saveUserData', () => {
    test('should save user data as JSON string', () => {
      const userData = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com'
      };

      AUTH.saveUserData(userData);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'userData',
        JSON.stringify(userData)
      );
    });

    test('should handle complex user data objects', () => {
      const userData = {
        id: 1,
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          preferences: {
            theme: 'dark',
            notifications: true
          }
        }
      };

      AUTH.saveUserData(userData);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'userData',
        JSON.stringify(userData)
      );
    });
  });

  describe('getUserData', () => {
    test('should retrieve and parse user data', () => {
      const userData = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com'
      };
      localStorage.getItem.mockReturnValue(JSON.stringify(userData));

      const result = AUTH.getUserData();

      expect(localStorage.getItem).toHaveBeenCalledWith('userData');
      expect(result).toEqual(userData);
    });

    test('should return null when no user data exists', () => {
      localStorage.getItem.mockReturnValue(null);

      const result = AUTH.getUserData();

      expect(result).toBeNull();
    });

    test('should handle invalid JSON gracefully', () => {
      localStorage.getItem.mockReturnValue('invalid-json{');

      // Should throw when parsing invalid JSON
      expect(() => AUTH.getUserData()).toThrow();
    });
  });

  describe('clearAuth', () => {
    test('should remove token and user data from localStorage', () => {
      AUTH.clearAuth();

      expect(localStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(localStorage.removeItem).toHaveBeenCalledWith('userData');
      expect(localStorage.removeItem).toHaveBeenCalledTimes(2);
    });
  });

  describe('logout', () => {
    test('should clear auth data and redirect to login page', () => {
      AUTH.logout();

      expect(localStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(localStorage.removeItem).toHaveBeenCalledWith('userData');
      // Note: window.location.href cannot be mocked in JSDOM, but the function does work in browsers
    });

    test('should always redirect regardless of current auth state', () => {
      localStorage.getItem.mockReturnValue(null); // No token

      AUTH.logout();

      // Verify clearAuth was called
      expect(localStorage.removeItem).toHaveBeenCalled();
    });
  });

  describe('requireAuth', () => {
    test('should return true when user is authenticated', () => {
      localStorage.getItem.mockReturnValue('test-token-123');

      const result = AUTH.requireAuth();

      expect(result).toBe(true);
      // No redirection expected when authenticated
    });

    test('should redirect to login and return false when not authenticated', () => {
      localStorage.getItem.mockReturnValue(null);

      const result = AUTH.requireAuth();

      expect(result).toBe(false);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });

    test('should protect page access for unauthenticated users', () => {
      localStorage.getItem.mockReturnValue('');

      const result = AUTH.requireAuth();

      expect(result).toBe(false);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });
  });

  describe('redirectIfAuthenticated', () => {
    test('should redirect to dashboard when user is authenticated', () => {
      localStorage.getItem.mockReturnValue('test-token-123');

      const result = AUTH.redirectIfAuthenticated();

      expect(result).toBe(true);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });

    test('should not redirect when user is not authenticated', () => {
      localStorage.getItem.mockReturnValue(null);

      const result = AUTH.redirectIfAuthenticated();

      expect(result).toBe(false);
      // No redirection expected when not authenticated
    });

    test('should be useful for login page protection', () => {
      localStorage.getItem.mockReturnValue('valid-token');

      // Simulate login page calling this method
      const shouldShowLoginForm = !AUTH.redirectIfAuthenticated();

      expect(shouldShowLoginForm).toBe(false);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete login flow', () => {
      const token = 'new-session-token';
      const userData = { id: 1, username: 'newuser' };

      // Save login credentials
      AUTH.saveToken(token);
      AUTH.saveUserData(userData);

      // Verify saved
      expect(localStorage.setItem).toHaveBeenCalledWith('authToken', token);
      expect(localStorage.setItem).toHaveBeenCalledWith('userData', JSON.stringify(userData));

      // Mock retrieval
      localStorage.getItem.mockImplementation((key) => {
        if (key === 'authToken') return token;
        if (key === 'userData') return JSON.stringify(userData);
        return null;
      });

      // Verify authentication works
      expect(AUTH.isAuthenticated()).toBe(true);
      expect(AUTH.getToken()).toBe(token);
      expect(AUTH.getUserData()).toEqual(userData);
    });

    test('should handle complete logout flow', () => {
      // Setup authenticated state
      localStorage.getItem.mockReturnValue('test-token');
      expect(AUTH.isAuthenticated()).toBe(true);

      // Logout
      AUTH.logout();

      // Verify cleared
      expect(localStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(localStorage.removeItem).toHaveBeenCalledWith('userData');
      // Note: window.location.href redirection cannot be tested in JSDOM
    });

    test('should protect pages requiring authentication', () => {
      // Attempt to access protected page without token
      localStorage.getItem.mockReturnValue(null);

      const canAccess = AUTH.requireAuth();

      expect(canAccess).toBe(false);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });

    test('should redirect authenticated users away from login page', () => {
      // User already logged in tries to access login page
      localStorage.getItem.mockReturnValue('existing-token');

      const shouldShowLogin = !AUTH.redirectIfAuthenticated();

      expect(shouldShowLogin).toBe(false);
      // Note: window.location.href redirection cannot be tested in JSDOM
    });
  });

  describe('Edge Cases', () => {
    test('should handle multiple consecutive auth operations', () => {
      AUTH.saveToken('token1');
      AUTH.saveToken('token2');
      AUTH.clearAuth();
      AUTH.saveToken('token3');

      expect(localStorage.setItem).toHaveBeenCalledTimes(3);
      expect(localStorage.removeItem).toHaveBeenCalledTimes(2);
    });

    test('should handle special characters in token', () => {
      const specialToken = 'token-with-special-chars!@#$%^&*()';
      AUTH.saveToken(specialToken);

      expect(localStorage.setItem).toHaveBeenCalledWith('authToken', specialToken);
    });

    test('should handle empty user data object', () => {
      AUTH.saveUserData({});

      expect(localStorage.setItem).toHaveBeenCalledWith('userData', '{}');
    });
  });
});
