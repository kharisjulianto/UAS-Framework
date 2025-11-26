/// <reference types="cypress" />

describe('Books Management', () => {
  beforeEach(() => {
    // Set up authenticated state
    cy.window().then((win) => {
      win.localStorage.setItem('authToken', 'test-auth-token');
    });

    // Mock API responses
    cy.intercept('GET', '**/api/books/', {
      statusCode: 200,
      body: {
        data: {
          results: [
            {
              id: 1,
              title: 'The Great Gatsby',
              author: 'F. Scott Fitzgerald',
              published_year: 1925,
              status: 'available',
              borrower: null
            },
            {
              id: 2,
              title: '1984',
              author: 'George Orwell',
              published_year: 1949,
              status: 'borrowed',
              borrower: 5
            }
          ]
        }
      }
    }).as('getBooks');
  });

  describe('View Books', () => {
    it('should display the books page', () => {
      cy.visit('/books.html');
      cy.contains('h1, h4', /books/i).should('be.visible');
    });

    it('should load and display books in a table', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Check table exists
      cy.get('table').should('be.visible');

      // Check for book titles
      cy.contains('The Great Gatsby').should('be.visible');
      cy.contains('1984').should('be.visible');
    });

    it('should display book status correctly', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Check for available badge
      cy.contains('The Great Gatsby')
        .parents('tr')
        .contains('.badge', 'Available').should('be.visible');

      // Check for borrowed badge
      cy.contains('1984')
        .parents('tr')
        .contains('.badge', 'Borrowed').should('be.visible');
    });

    it('should show message when no books are available', () => {
      cy.intercept('GET', '**/api/books/', {
        statusCode: 200,
        body: {
          data: { results: [] }
        }
      }).as('getEmptyBooks');

      cy.visit('/books.html');
      cy.wait('@getEmptyBooks');

      cy.contains(/no books found/i).should('be.visible');
    });

    it('should handle API errors gracefully', () => {
      cy.intercept('GET', '**/api/books/', {
        statusCode: 500,
        body: { message: 'Internal server error' }
      }).as('getBooksError');

      cy.visit('/books.html');
      cy.wait('@getBooksError');

      cy.contains(/error loading books/i).should('be.visible');
    });
  });

  describe('Add Book', () => {
    it('should open add book modal when clicking add button', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.contains('button', /add.*book/i).click();
      cy.get('#addBookModal, .modal').should('be.visible');
    });

    it('should successfully add a new book', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('POST', '**/api/books/', {
        statusCode: 201,
        body: {
          data: {
            id: 3,
            title: 'To Kill a Mockingbird',
            author: 'Harper Lee',
            published_year: 1960,
            status: 'available',
            borrower: null
          }
        }
      }).as('createBook');

      // Mock the refresh call after adding
      cy.intercept('GET', '**/api/books/', {
        statusCode: 200,
        body: {
          data: {
            results: [
              {
                id: 3,
                title: 'To Kill a Mockingbird',
                author: 'Harper Lee',
                published_year: 1960,
                status: 'available',
                borrower: null
              }
            ]
          }
        }
      }).as('getRefreshedBooks');

      // Open modal
      cy.contains('button', /add.*book/i).click();

      // Fill form
      cy.get('#addBookModal input[name="title"], #addBookModal input[placeholder*="title"]')
        .type('To Kill a Mockingbird');
      cy.get('#addBookModal input[name="author"], #addBookModal input[placeholder*="author"]')
        .type('Harper Lee');
      cy.get('#addBookModal input[name="published_year"], #addBookModal input[placeholder*="year"]')
        .type('1960');

      // Submit
      cy.get('#addBookModal button[type="submit"]').click();

      cy.wait('@createBook');
      cy.wait('@getRefreshedBooks');

      // Modal should close
      cy.get('#addBookModal').should('not.be.visible');
    });

    it('should show validation error for invalid input', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.contains('button', /add.*book/i).click();

      // Try to submit empty form
      cy.get('#addBookModal button[type="submit"]').click();

      // Should show validation (HTML5 or custom)
      cy.get('#addBookModal input:invalid').should('exist');
    });

    it('should handle API errors when adding book', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('POST', '**/api/books/', {
        statusCode: 400,
        body: {
          message: 'Invalid book data'
        }
      }).as('createBookError');

      cy.contains('button', /add.*book/i).click();

      // Wait for modal to be visible
      cy.get('#addBookModal').should('be.visible');

      cy.get('#addBookModal input[name="title"], #addBookModal input[placeholder*="title"]')
        .type('Test Book');
      cy.get('#addBookModal input[name="author"], #addBookModal input[placeholder*="author"]')
        .type('Test Author');
      cy.get('#addBookModal input[name="published_year"], #addBookModal input[placeholder*="year"]')
        .type('2020');

      cy.get('#addBookModal button[type="submit"]').click();

      cy.wait('@createBookError');

      // Should show error message
      cy.contains(/error|invalid/i).should('be.visible');
    });
  });

  describe('Edit Book', () => {
    it('should open edit modal when clicking edit button', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Mock GET single book
      cy.intercept('GET', '**/api/books/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            published_year: 1925,
            status: 'available'
          }
        }
      }).as('getBook');

      cy.get('[data-id="1"].edit-btn, tr:first button[title="Edit"]').click();

      cy.get('#editBookModal, .modal').should('be.visible');
    });

    it('should successfully update a book', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('GET', '**/api/books/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            published_year: 1925
          }
        }
      });

      cy.intercept('PUT', '**/api/books/1/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            title: 'The Great Gatsby - Updated',
            author: 'F. Scott Fitzgerald',
            published_year: 1925
          }
        }
      }).as('updateBook');

      cy.intercept('GET', '**/api/books/', {
        statusCode: 200,
        body: {
          data: {
            results: [{
              id: 1,
              title: 'The Great Gatsby - Updated',
              author: 'F. Scott Fitzgerald',
              published_year: 1925,
              status: 'available'
            }]
          }
        }
      }).as('getRefreshedBooks');

      // Click edit
      cy.get('[data-id="1"].edit-btn, tr:first button[title="Edit"]').click();

      // Update title
      cy.get('#editBookModal input[name="title"], #editBookModal input[placeholder*="title"]')
        .clear()
        .type('The Great Gatsby - Updated');

      // Submit
      cy.get('#editBookModal button[type="submit"]').click();

      cy.wait('@updateBook');
      cy.wait('@getRefreshedBooks');
    });
  });

  describe('Delete Book', () => {
    it('should successfully delete a book after confirmation', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('DELETE', '**/api/books/1/', {
        statusCode: 204
      }).as('deleteBook');

      cy.intercept('GET', '**/api/books/', {
        statusCode: 200,
        body: {
          data: {
            results: [{
              id: 2,
              title: '1984',
              author: 'George Orwell',
              published_year: 1949,
              status: 'borrowed'
            }]
          }
        }
      }).as('getRefreshedBooks');

      // Stub window.confirm
      cy.window().then((win) => {
        cy.stub(win, 'confirm').returns(true);
      });

      // Click delete
      cy.get('[data-id="1"].delete-btn, tr:first button[title="Delete"]').click();

      cy.wait('@deleteBook');
      cy.wait('@getRefreshedBooks');

      // Book should be removed from list
      cy.contains('The Great Gatsby').should('not.exist');
    });

    it('should cancel deletion if user cancels confirmation', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Stub window.confirm to return false
      cy.window().then((win) => {
        cy.stub(win, 'confirm').returns(false);
      });

      // Click delete
      cy.get('[data-id="1"].delete-btn, tr:first button[title="Delete"]').click();

      // Book should still be visible
      cy.contains('The Great Gatsby').should('be.visible');
    });
  });

  describe('Books Table Features', () => {
    it('should display action buttons for each book', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Check first data row has edit and delete buttons
      cy.get('#booksTableBody tr').first().within(() => {
        cy.get('button[title="Edit"], .edit-btn').should('exist');
        cy.get('button[title="Delete"], .delete-btn').should('exist');
      });
    });

    it('should show borrow button only for available books', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Available book should have borrow button
      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .should('exist');

      // Borrowed book should not have borrow button
      cy.contains('1984')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .should('not.exist');
    });
  });

  describe('Borrow Book Feature', () => {
    beforeEach(() => {
      // Mock members API for borrow modal
      cy.intercept('GET', '**/api/members/', {
        statusCode: 200,
        body: {
          data: {
            results: [
              {
                id: 5,
                first_name: 'John',
                last_name: 'Doe',
                email: 'john@example.com',
                phone: '555-0001'
              },
              {
                id: 6,
                first_name: 'Jane',
                last_name: 'Smith',
                email: 'jane@example.com',
                phone: '555-0002'
              }
            ]
          }
        }
      }).as('getMembers');
    });

    it('should open borrow modal when clicking borrow button', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Click borrow button on available book
      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .click();

      cy.get('#borrowBookModal, .modal').should('be.visible');
    });

    it('should load members list in borrow modal', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .click();

      cy.wait('@getMembers');

      // Check if members are loaded in the select
      cy.get('#borrowMemberId, select[name="member_id"]').should('exist');
    });

    it('should successfully borrow a book', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('POST', '**/api/books/1/borrow/', {
        statusCode: 200,
        body: {
          data: {
            id: 1,
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            published_year: 1925,
            status: 'borrowed',
            borrower: 5
          }
        }
      }).as('borrowBook');

      // Mock refresh after borrowing
      cy.intercept('GET', '**/api/books/', {
        statusCode: 200,
        body: {
          data: {
            results: [
              {
                id: 1,
                title: 'The Great Gatsby',
                author: 'F. Scott Fitzgerald',
                published_year: 1925,
                status: 'borrowed',
                borrower: 5
              },
              {
                id: 2,
                title: '1984',
                author: 'George Orwell',
                published_year: 1949,
                status: 'borrowed',
                borrower: 5
              }
            ]
          }
        }
      }).as('getRefreshedBooks');

      // Click borrow button
      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .click();

      cy.wait('@getMembers');

      // Wait for options to be populated (not just "Loading...")
      cy.get('#borrowMemberId option[value="5"]').should('exist');

      // Select a member
      cy.get('#borrowMemberId, select[name="member_id"]').select('5');

      // Submit borrow form
      cy.get('#borrowBookModal button[type="submit"]').click();

      cy.wait('@borrowBook');
      cy.wait('@getRefreshedBooks');

      // Modal should close
      cy.get('#borrowBookModal').should('not.be.visible');
    });

    it('should show book title in borrow modal', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .click();

      // Should display book title in modal
      cy.get('#borrowBookModal').should('contain', 'The Great Gatsby');
    });

    it('should handle API errors when borrowing', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      cy.intercept('POST', '**/api/books/1/borrow/', {
        statusCode: 400,
        body: {
          message: 'Book already borrowed'
        }
      }).as('borrowBookError');

      cy.contains('The Great Gatsby')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .click();

      cy.wait('@getMembers');

      // Wait for options to be populated
      cy.get('#borrowMemberId option[value="5"]').should('exist');

      cy.get('#borrowMemberId, select[name="member_id"]').select('5');
      cy.get('#borrowBookModal button[type="submit"]').click();

      cy.wait('@borrowBookError');

      // Should show error message
      cy.contains(/error|already borrowed/i, { timeout: 5000 }).should('be.visible');
    });

    it('should not show borrow button for already borrowed books', () => {
      cy.visit('/books.html');
      cy.wait('@getBooks');

      // Borrowed book should not have borrow button
      cy.contains('1984')
        .parents('tr')
        .find('button[title="Borrow"], .borrow-btn')
        .should('not.exist');
    });
  });
});

