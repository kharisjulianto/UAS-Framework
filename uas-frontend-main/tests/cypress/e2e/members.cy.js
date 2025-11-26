/// <reference types="cypress" />

describe('Members Management', () => {
  beforeEach(() => {
    // Set up authenticated state
    cy.window().then((win) => {
      win.localStorage.setItem('authToken', 'test-auth-token');
    });

    // Mock API responses
    cy.intercept('GET', '**/api/members/', {
      statusCode: 200,
      body: {
        data: {
          results: [
            {
              id: 1,
              name: 'John Doe',
              email: 'john@example.com',
              phone: '555-0101',
              address: '123 Main St'
            },
            {
              id: 2,
              name: 'Jane Smith',
              email: 'jane@example.com',
              phone: '555-0102',
              address: '456 Oak Ave'
            }
          ]
        }
      }
    }).as('getMembers');
  });

  describe('View Members', () => {
    it('should display the members page', () => {
      cy.visit('/members.html');
      cy.contains('h1, h4', /members/i).should('be.visible');
    });

    it('should load and display members in a table', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Check table exists
      cy.get('table').should('be.visible');

      // Check for member names
      cy.contains('John Doe').should('be.visible');
      cy.contains('Jane Smith').should('be.visible');
    });

    it('should display member contact information', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Check for email
      cy.contains('john@example.com').should('be.visible');

      // Check for phone
      cy.contains('555-0101').should('be.visible');
    });

    it('should show message when no members are available', () => {
      cy.intercept('GET', '**/api/members/', {
        statusCode: 200,
        body: {
          data: { results: [] }
        }
      }).as('getEmptyMembers');

      cy.visit('/members.html');
      cy.wait('@getEmptyMembers');

      cy.contains(/no members found/i).should('be.visible');
    });

    it('should handle API errors gracefully', () => {
      cy.intercept('GET', '**/api/members/', {
        statusCode: 500,
        body: { message: 'Internal server error' }
      }).as('getMembersError');

      cy.visit('/members.html');
      cy.wait('@getMembersError');

      cy.contains(/error loading members/i).should('be.visible');
    });
  });

  describe('Add Member', () => {
    it('should open add member modal when clicking add button', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.contains('button', /add.*member/i).click();
      cy.get('#addMemberModal, .modal').should('be.visible');
    });

    it('should successfully add a new member', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.intercept('POST', '**/api/members/', {
        statusCode: 201,
        body: {
          data: {
            id: 3,
            name: 'Bob Johnson',
            email: 'bob@example.com',
            phone: '555-0103',
            address: '789 Pine Rd'
          }
        }
      }).as('createMember');

      // Mock the refresh call after adding
      cy.intercept('GET', '**/api/members/', {
        statusCode: 200,
        body: {
          data: {
            results: [
              {
                id: 3,
                name: 'Bob Johnson',
                email: 'bob@example.com',
                phone: '555-0103',
                address: '789 Pine Rd'
              }
            ]
          }
        }
      }).as('getRefreshedMembers');

      // Open modal
      cy.contains('button', /add.*member/i).click();

      // Fill form
      cy.get('#addMemberModal input[name="name"], #addMemberModal input[placeholder*="name"]')
        .type('Bob Johnson');
      cy.get('#addMemberModal input[name="email"], #addMemberModal input[type="email"]')
        .type('bob@example.com');
      cy.get('#addMemberModal input[name="phone"], #addMemberModal input[placeholder*="phone"]')
        .type('555-0103');
      cy.get('#addMemberModal input[name="address"], #addMemberModal input[placeholder*="address"], #addMemberModal textarea[name="address"]')
        .type('789 Pine Rd');

      // Submit
      cy.get('#addMemberModal button[type="submit"]').click();

      cy.wait('@createMember');
      cy.wait('@getRefreshedMembers');

      // Modal should close
      cy.get('#addMemberModal').should('not.be.visible');
    });

    it('should show validation error for invalid email', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.contains('button', /add.*member/i).click();

      // Enter invalid email
      cy.get('#addMemberModal input[name="email"], #addMemberModal input[type="email"]')
        .type('invalid-email');

      // Try to submit
      cy.get('#addMemberModal button[type="submit"]').click();

      // Should show validation (HTML5 validation)
      cy.get('#addMemberModal input[type="email"]:invalid').should('exist');
    });

    it('should handle API errors when adding member', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.intercept('POST', '**/api/members/', {
        statusCode: 400,
        body: {
          message: 'Invalid member data'
        }
      }).as('createMemberError');

      cy.contains('button', /add.*member/i).click();

      cy.get('#addMemberModal input[name="name"], #addMemberModal input[placeholder*="name"]')
        .type('Test Member');
      cy.get('#addMemberModal input[name="email"], #addMemberModal input[type="email"]')
        .type('test@example.com');
      cy.get('#addMemberModal input[name="phone"], #addMemberModal input[placeholder*="phone"]')
        .type('555-0000');
      cy.get('#addMemberModal input[name="address"], #addMemberModal input[placeholder*="address"], #addMemberModal textarea[name="address"]')
        .type('Test Address');

      cy.get('#addMemberModal button[type="submit"]').click();

      cy.wait('@createMemberError');

      // Should show error message
      cy.contains(/error|invalid/i).should('be.visible');
    });
  });

  describe('Edit Member', () => {
    it('should open edit modal when clicking edit button', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Mock GET single member
      cy.intercept('GET', '**/api/members/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-0101',
            address: '123 Main St'
          }
        }
      }).as('getMember');

      cy.get('[data-id="1"].edit-btn, tr:first button[title="Edit"]').click();

      cy.get('#editMemberModal, .modal').should('be.visible');
    });

    it('should successfully update a member', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.intercept('GET', '**/api/members/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            name: 'John Doe',
            email: 'john@example.com',
            phone: '555-0101',
            address: '123 Main St'
          }
        }
      });

      cy.intercept('PUT', '**/api/members/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            name: 'John Doe Updated',
            email: 'john.updated@example.com',
            phone: '555-0101',
            address: '123 Main St'
          }
        }
      }).as('updateMember');

      cy.intercept('GET', '**/api/members/', {
        statusCode: 200,
        body: {
          data: {
            results: [{
              id: 1,
              name: 'John Doe Updated',
              email: 'john.updated@example.com',
              phone: '555-0101',
              address: '123 Main St'
            }]
          }
        }
      }).as('getRefreshedMembers');

      // Click edit
      cy.get('[data-id="1"].edit-btn, tr:first button[title="Edit"]').click();

      // Update name and email
      cy.get('#editMemberModal input[name="name"], #editMemberModal input[placeholder*="name"]')
        .clear()
        .type('John Doe Updated');
      cy.get('#editMemberModal input[name="email"], #editMemberModal input[type="email"]')
        .clear()
        .type('john.updated@example.com');

      // Submit
      cy.get('#editMemberModal button[type="submit"]').click();

      cy.wait('@updateMember');
      cy.wait('@getRefreshedMembers');
    });
  });

  describe('Delete Member', () => {
    it('should successfully delete a member after confirmation', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      cy.intercept('DELETE', '**/api/members/1/', {
        statusCode: 204
      }).as('deleteMember');

      // Stub window.confirm
      cy.window().then((win) => {
        cy.stub(win, 'confirm').returns(true);
      });

      // Click delete on first member's delete button
      cy.get('#membersTableBody tr').first().find('.delete-btn').click();

      cy.wait('@deleteMember');

      // Member row should be removed from DOM
      cy.contains('John Doe').should('not.exist');
      cy.contains('Jane Smith').should('be.visible');
    });

    it('should cancel deletion if user cancels confirmation', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Stub window.confirm to return false
      cy.window().then((win) => {
        cy.stub(win, 'confirm').returns(false);
      });

      // Click delete
      cy.get('[data-id="1"].delete-btn, tr:first button[title="Delete"]').click();

      // Member should still be visible
      cy.contains('John Doe').should('be.visible');
    });
  });

  describe('Members Table Features', () => {
    it('should display action buttons for each member', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Check first data row has edit and delete buttons
      cy.get('#membersTableBody tr').first().within(() => {
        cy.get('button[title="Edit"], .edit-btn').should('exist');
        cy.get('button[title="Delete"], .delete-btn').should('exist');
      });
    });

    it('should display all member information columns', () => {
      cy.visit('/members.html');
      cy.wait('@getMembers');

      // Check headers exist
      cy.contains('th', /name/i).should('be.visible');
      cy.contains('th', /email/i).should('be.visible');
      cy.contains('th', /phone/i).should('be.visible');
    });
  });
});
