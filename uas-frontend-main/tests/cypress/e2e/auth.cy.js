/// <reference types="cypress" />

describe('Authentication Flow', () => {
  beforeEach(() => {
    // Clear any existing auth data
    cy.clearLocalStorage();
  });

  describe('Login Page', () => {
    it('should display the login form', () => {
      cy.visit('/auth-login.html');
      cy.get('input[type="text"], input[type="email"]').should('be.visible');
      cy.get('input[type="password"]').should('be.visible');
      cy.get('button[type="submit"]').should('be.visible');
    });

    it('should show error message with invalid credentials', () => {
      cy.visit('/auth-login.html');

      // Intercept the login API call
      cy.intercept('POST', '**/api/auth/login/', {
        statusCode: 401,
        body: {
          message: 'Invalid credentials'
        }
      }).as('loginRequest');

      // Fill in the form
      cy.get('input[type="text"], input[type="email"]').type('invalid@example.com');
      cy.get('input[type="password"]').type('wrongpassword');
      cy.get('button[type="submit"]').click();

      // Wait for the request
      cy.wait('@loginRequest');

      // Check for error message
      cy.get('.error-message, .alert-danger')
        .should('be.visible')
        .and('contain', 'Invalid credentials');
    });

    it('should successfully login with valid credentials', () => {
      cy.visit('/auth-login.html');

      // Intercept the login API call with success
      cy.intercept('POST', '**/api/auth/login/', {
        statusCode: 200,
        body: {
          data: {
            token: 'test-auth-token-12345',
            user: {
              id: 1,
              username: 'admin',
              email: 'admin@library.com'
            }
          }
        }
      }).as('loginRequest');

      // Fill in the form
      cy.get('input[type="text"], input[type="email"]').type('admin');
      cy.get('input[type="password"]').type('password123');
      cy.get('button[type="submit"]').click();

      // Wait for the request
      cy.wait('@loginRequest');

      // Should redirect to dashboard
      cy.url().should('include', 'index.html');

      // Check that token is stored
      cy.window().its('localStorage.authToken').should('equal', 'test-auth-token-12345');
    });

    it('should redirect to dashboard if already authenticated', () => {
      // Set auth token
      cy.window().then((win) => {
        win.localStorage.setItem('authToken', 'test-token');
      });

      cy.visit('/auth-login.html');

      // Should redirect to dashboard
      cy.url().should('include', 'index.html');
    });
  });

  describe('Logout Functionality', () => {
    beforeEach(() => {
      // Set up authenticated state
      cy.window().then((win) => {
        win.localStorage.setItem('authToken', 'test-auth-token');
        win.localStorage.setItem('userData', JSON.stringify({
          id: 1,
          username: 'admin'
        }));
      });
    });

    it('should display logout button when authenticated', () => {
      cy.visit('/index.html');

      // Check for profile dropdown or logout button
      cy.get('#logoutBtn, [id*="logout"], [class*="logout"]', { timeout: 10000 })
        .should('exist');
    });

    it('should successfully logout and redirect to login page', () => {
      cy.visit('/index.html');

      // Open user dropdown and click logout button
      cy.get('#page-header-user-dropdown').click();
      cy.get('#logoutBtn').click();

      // Should redirect to login page
      cy.url().should('include', 'auth-login.html');

      // Check that auth data is cleared
      cy.window().then((win) => {
        expect(win.localStorage.getItem('authToken')).to.be.null;
        expect(win.localStorage.getItem('userData')).to.be.null;
      });
    });

    it('should clear all session data on logout', () => {
      cy.visit('/index.html');

      // Verify token exists before logout
      cy.window().its('localStorage.authToken').should('exist');

      // Open user dropdown and click logout
      cy.get('#page-header-user-dropdown').click();
      cy.get('#logoutBtn').click();

      // Verify all auth data is cleared
      cy.window().then((win) => {
        expect(win.localStorage.getItem('authToken')).to.be.null;
        expect(win.localStorage.getItem('userData')).to.be.null;
      });
    });
  });

  describe('Route Protection', () => {
    it('should redirect to login if accessing protected page without auth', () => {
      cy.visit('/index.html');
      cy.url().should('include', 'auth-login.html');
    });

    it('should redirect to login if accessing books page without auth', () => {
      cy.visit('/books.html');
      cy.url().should('include', 'auth-login.html');
    });

    it('should redirect to login if accessing members page without auth', () => {
      cy.visit('/members.html');
      cy.url().should('include', 'auth-login.html');
    });

    it('should allow access to protected pages when authenticated', () => {
      // Set auth token
      cy.window().then((win) => {
        win.localStorage.setItem('authToken', 'test-token');
      });

      cy.visit('/index.html');
      cy.url().should('include', 'index.html');
      cy.url().should('not.include', 'auth-login.html');
    });
  });

  describe('Session Persistence', () => {
    it('should maintain session across page navigation', () => {
      // Login first
      cy.visit('/auth-login.html');

      cy.intercept('POST', '**/api/auth/login/', {
        statusCode: 200,
        body: {
          data: {
            token: 'persistent-token',
            user: { id: 1, username: 'admin' }
          }
        }
      });

      cy.get('input[type="text"], input[type="email"]').type('admin');
      cy.get('input[type="password"]').type('password');
      cy.get('button[type="submit"]').click();

      // Navigate to different pages
      cy.visit('/books.html');
      cy.window().its('localStorage.authToken').should('equal', 'persistent-token');

      cy.visit('/members.html');
      cy.window().its('localStorage.authToken').should('equal', 'persistent-token');

      cy.visit('/index.html');
      cy.window().its('localStorage.authToken').should('equal', 'persistent-token');
    });
  });
});
