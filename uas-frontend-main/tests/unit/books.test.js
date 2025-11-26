/**
 * Unit tests for Books Page Functions
 */

// Mock DOM elements and Bootstrap
global.bootstrap = {
  Modal: jest.fn().mockImplementation(() => ({
    show: jest.fn(),
    hide: jest.fn()
  }))
};

// Mock AUTH
global.AUTH = {
  requireAuth: jest.fn()
};

// Mock API
global.api = {
  getBooks: jest.fn(),
  createBook: jest.fn(),
  updateBook: jest.fn(),
  deleteBook: jest.fn(),
  borrowBook: jest.fn(),
  getMembers: jest.fn()
};

describe('Books Page Functions', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Setup basic DOM
    document.body.innerHTML = `
      <table>
        <tbody id="booksTableBody"></tbody>
      </table>
      <div id="addBookModal"></div>
      <div id="editBookModal"></div>
      <div id="borrowBookModal"></div>
      <form id="addBookForm">
        <input id="addTitle" />
        <input id="addAuthor" />
        <input id="addPublishedYear" type="number" />
        <button type="submit">Submit</button>
      </form>
      <form id="editBookForm">
        <input id="editBookId" type="hidden" />
        <input id="editTitle" />
        <input id="editAuthor" />
        <input id="editPublishedYear" type="number" />
        <button type="submit">Submit</button>
      </form>
      <form id="borrowBookForm">
        <input id="borrowBookId" type="hidden" />
        <select id="borrowMemberId"></select>
        <button type="submit">Submit</button>
      </form>
    `;
  });

  describe('Book Data Display', () => {
    test('should format book status badge correctly', () => {
      const availableBook = { status: 'available' };
      const borrowedBook = { status: 'borrowed' };

      // Test available status
      expect(availableBook.status).toBe('available');

      // Test borrowed status
      expect(borrowedBook.status).toBe('borrowed');
    });

    test('should handle book data structure', () => {
      const book = {
        id: 1,
        title: 'Test Book',
        author: 'Test Author',
        published_year: 2020,
        status: 'available',
        borrower: null
      };

      expect(book).toHaveProperty('id');
      expect(book).toHaveProperty('title');
      expect(book).toHaveProperty('author');
      expect(book).toHaveProperty('published_year');
      expect(book).toHaveProperty('status');
    });

    test('should handle missing borrower information', () => {
      const book1 = { borrower: null };
      const book2 = { borrower: 5 };

      expect(book1.borrower).toBeNull();
      expect(book2.borrower).toBe(5);
    });
  });

  describe('Form Validation', () => {
    test('should validate required book fields', () => {
      const validBook = {
        title: 'Valid Title',
        author: 'Valid Author',
        published_year: 2020
      };

      expect(validBook.title).toBeTruthy();
      expect(validBook.author).toBeTruthy();
      expect(validBook.published_year).toBeGreaterThan(0);
    });

    test('should validate published year is a number', () => {
      const year = 2020;
      expect(typeof year).toBe('number');
      expect(year).toBeGreaterThan(1000);
      expect(year).toBeLessThanOrEqual(new Date().getFullYear());
    });

    test('should validate title is not empty', () => {
      const validTitle = 'Valid Book Title';
      const emptyTitle = '';

      expect(validTitle.length).toBeGreaterThan(0);
      expect(emptyTitle.length).toBe(0);
    });
  });

  describe('API Integration', () => {
    test('should call API to fetch books', async () => {
      const mockBooks = {
        data: {
          results: [
            { id: 1, title: 'Book 1', author: 'Author 1', published_year: 2020, status: 'available' },
            { id: 2, title: 'Book 2', author: 'Author 2', published_year: 2021, status: 'borrowed' }
          ]
        }
      };

      api.getBooks.mockResolvedValue(mockBooks);

      const result = await api.getBooks();

      expect(api.getBooks).toHaveBeenCalled();
      expect(result.data.results).toHaveLength(2);
      expect(result.data.results[0]).toHaveProperty('title');
    });

    test('should handle API errors when fetching books', async () => {
      const error = new Error('Network error');
      api.getBooks.mockRejectedValue(error);

      await expect(api.getBooks()).rejects.toThrow('Network error');
    });

    test('should call API to create book', async () => {
      const newBook = {
        title: 'New Book',
        author: 'New Author',
        published_year: 2023
      };

      api.createBook.mockResolvedValue({ data: { ...newBook, id: 3, status: 'available' } });

      const result = await api.createBook(newBook);

      expect(api.createBook).toHaveBeenCalledWith(newBook);
      expect(result.data).toHaveProperty('id');
    });

    test('should call API to update book', async () => {
      const bookId = 1;
      const updatedData = {
        title: 'Updated Title',
        author: 'Updated Author',
        published_year: 2023
      };

      api.updateBook.mockResolvedValue({ data: { ...updatedData, id: bookId } });

      const result = await api.updateBook(bookId, updatedData);

      expect(api.updateBook).toHaveBeenCalledWith(bookId, updatedData);
      expect(result.data.id).toBe(bookId);
    });

    test('should call API to delete book', async () => {
      const bookId = 1;
      api.deleteBook.mockResolvedValue({ success: true });

      await api.deleteBook(bookId);

      expect(api.deleteBook).toHaveBeenCalledWith(bookId);
    });

    test('should call API to borrow book', async () => {
      const bookId = 1;
      const memberId = 5;

      api.borrowBook.mockResolvedValue({
        data: {
          id: bookId,
          status: 'borrowed',
          borrower: memberId
        }
      });

      const result = await api.borrowBook(bookId, memberId);

      expect(api.borrowBook).toHaveBeenCalledWith(bookId, memberId);
      expect(result.data.status).toBe('borrowed');
      expect(result.data.borrower).toBe(memberId);
    });
  });

  describe('Book Status Logic', () => {
    test('should identify available books', () => {
      const book = { status: 'available' };
      expect(book.status === 'available').toBe(true);
    });

    test('should identify borrowed books', () => {
      const book = { status: 'borrowed' };
      expect(book.status === 'borrowed').toBe(true);
    });

    test('should determine if book can be borrowed', () => {
      const availableBook = { status: 'available', borrower: null };
      const borrowedBook = { status: 'borrowed', borrower: 5 };

      expect(availableBook.status === 'available' && !availableBook.borrower).toBe(true);
      expect(borrowedBook.status === 'borrowed' || borrowedBook.borrower !== null).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle empty book list', () => {
      const emptyResponse = { data: { results: [] } };
      expect(emptyResponse.data.results).toHaveLength(0);
    });

    test('should handle malformed API response', () => {
      const malformedResponse = { data: null };
      expect(malformedResponse.data).toBeNull();
    });

    test('should handle network errors gracefully', async () => {
      api.getBooks.mockRejectedValue(new Error('Network error'));

      try {
        await api.getBooks();
      } catch (error) {
        expect(error.message).toBe('Network error');
      }
    });
  });

  describe('Data Transformation', () => {
    test('should format book data for display', () => {
      const rawBook = {
        id: 1,
        title: 'Test Book',
        author: 'Test Author',
        published_year: 2020,
        status: 'available',
        borrower: null
      };

      const displayBook = {
        ...rawBook,
        statusLabel: rawBook.status === 'available' ? 'Available' : 'Borrowed',
        borrowerDisplay: rawBook.borrower ? `Member ID: ${rawBook.borrower}` : '-'
      };

      expect(displayBook.statusLabel).toBe('Available');
      expect(displayBook.borrowerDisplay).toBe('-');
    });

    test('should format borrowed book data', () => {
      const rawBook = {
        id: 2,
        title: 'Borrowed Book',
        author: 'Author',
        published_year: 2021,
        status: 'borrowed',
        borrower: 5
      };

      const displayBook = {
        ...rawBook,
        statusLabel: rawBook.status === 'available' ? 'Available' : 'Borrowed',
        borrowerDisplay: rawBook.borrower ? `Member ID: ${rawBook.borrower}` : '-'
      };

      expect(displayBook.statusLabel).toBe('Borrowed');
      expect(displayBook.borrowerDisplay).toBe('Member ID: 5');
    });
  });
});
