/**
 * API Client Tests
 * Unit tests for the APIClient class
 */

// Mock fetch globally
global.fetch = jest.fn();

// Import or define APIClient (since we're testing browser code, we need to copy the class)
class APIClient {
  constructor(config = {}) {
    this.baseURL = config.baseURL || 'http://127.0.0.1:8000';
    this.timeout = config.timeout || 10000;
    this.defaultHeaders = config.headers || { 'Content-Type': 'application/json' };
  }

  getAuthHeaders() {
    const token = localStorage.getItem('authToken');
    return {
      ...this.defaultHeaders,
      ...(token ? { 'Authorization': `Token ${token}` } : {})
    };
  }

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
      const response = await fetch(url, config);

      if (response.status === 204) {
        return { success: true };
      }

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.data?.error || data.message || 'Request failed',
          data: data
        };
      }

      return data;
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw {
        status: 0,
        message: 'Network error or server unavailable',
        originalError: error
      };
    }
  }

  async get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint, data) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async put(endpoint, data) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  async login(username, password) {
    return this.post('/api/auth/login/', { username, password });
  }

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

  async deleteBook(id) {
    return this.delete(`/api/books/${id}/`);
  }
}

describe('APIClient', () => {
  let apiClient;

  beforeEach(() => {
    // Reset fetch mock
    fetch.mockClear();

    // Create new API client instance
    apiClient = new APIClient({
      baseURL: 'http://localhost:8000',
      timeout: 10000,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  describe('Constructor', () => {
    test('should initialize with default config', () => {
      const client = new APIClient();
      expect(client.baseURL).toBe('http://127.0.0.1:8000');
      expect(client.timeout).toBe(10000);
    });

    test('should initialize with custom config', () => {
      const client = new APIClient({
        baseURL: 'http://example.com',
        timeout: 5000
      });
      expect(client.baseURL).toBe('http://example.com');
      expect(client.timeout).toBe(5000);
    });
  });

  describe('getAuthHeaders', () => {
    test('should return headers without token when not authenticated', () => {
      localStorage.getItem.mockReturnValue(null);
      const headers = apiClient.getAuthHeaders();
      expect(headers).toEqual({ 'Content-Type': 'application/json' });
    });

    test('should return headers with token when authenticated', () => {
      localStorage.getItem.mockReturnValue('test-token-123');
      const headers = apiClient.getAuthHeaders();
      expect(headers).toEqual({
        'Content-Type': 'application/json',
        'Authorization': 'Token test-token-123'
      });
    });
  });

  describe('login', () => {
    test('should successfully login with valid credentials', async () => {
      const mockResponse = {
        success: true,
        data: {
          token: 'test-token-123',
          user: { id: 1, username: 'testuser' }
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      const result = await apiClient.login('testuser', 'password123');

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/auth/login/',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ username: 'testuser', password: 'password123' })
        })
      );
      expect(result).toEqual(mockResponse);
    });

    test('should handle login failure with invalid credentials', async () => {
      const mockError = {
        message: 'Invalid credentials',
        data: { error: 'Invalid credentials' }
      };

      fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => mockError
      });

      await expect(apiClient.login('wronguser', 'wrongpass'))
        .rejects
        .toMatchObject({
          status: 401,
          message: 'Invalid credentials'
        });
    });

    test('should handle network error', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(apiClient.login('testuser', 'password'))
        .rejects
        .toMatchObject({
          status: 0,
          message: 'Network error or server unavailable'
        });
    });
  });

  describe('getBooks', () => {
    test('should fetch all books successfully', async () => {
      const mockBooks = {
        success: true,
        data: {
          results: [
            { id: 1, title: 'Book 1', author: 'Author 1' },
            { id: 2, title: 'Book 2', author: 'Author 2' }
          ]
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockBooks
      });

      const result = await apiClient.getBooks();

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/books/',
        expect.objectContaining({
          method: 'GET'
        })
      );
      expect(result).toEqual(mockBooks);
    });

    test('should include authorization header when token exists', async () => {
      localStorage.getItem.mockReturnValue('test-token-123');

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: { results: [] } })
      });

      await apiClient.getBooks();

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/books/',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Token test-token-123'
          })
        })
      );
    });
  });

  describe('createBook', () => {
    test('should create a book successfully', async () => {
      const newBook = {
        title: 'New Book',
        author: 'New Author',
        isbn: '1234567890',
        status: 'available'
      };

      const mockResponse = {
        success: true,
        data: { id: 1, ...newBook }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => mockResponse
      });

      const result = await apiClient.createBook(newBook);

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/books/',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(newBook)
        })
      );
      expect(result).toEqual(mockResponse);
    });

    test('should handle validation errors when creating book', async () => {
      const invalidBook = { title: '' }; // Missing required fields

      fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          message: 'Validation error',
          data: { error: 'Title is required' }
        })
      });

      await expect(apiClient.createBook(invalidBook))
        .rejects
        .toMatchObject({
          status: 400,
          message: 'Title is required'
        });
    });
  });

  describe('updateBook', () => {
    test('should update a book successfully', async () => {
      const updatedData = { title: 'Updated Title' };
      const mockResponse = {
        success: true,
        data: { id: 1, title: 'Updated Title', author: 'Author' }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => mockResponse
      });

      const result = await apiClient.updateBook(1, updatedData);

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/books/1/',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(updatedData)
        })
      );
      expect(result).toEqual(mockResponse);
    });
  });

  describe('deleteBook', () => {
    test('should delete a book successfully', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        json: async () => ({})
      });

      const result = await apiClient.deleteBook(1);

      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:8000/api/books/1/',
        expect.objectContaining({
          method: 'DELETE'
        })
      );
      expect(result).toEqual({ success: true });
    });

    test('should handle 404 when deleting non-existent book', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({
          message: 'Book not found',
          data: { error: 'Not found' }
        })
      });

      await expect(apiClient.deleteBook(999))
        .rejects
        .toMatchObject({
          status: 404,
          message: 'Not found'
        });
    });
  });

  describe('Error Handling', () => {
    test('should handle 500 server error', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({
          message: 'Internal server error'
        })
      });

      await expect(apiClient.getBooks())
        .rejects
        .toMatchObject({
          status: 500,
          message: 'Internal server error'
        });
    });

    test('should handle timeout error', async () => {
      fetch.mockRejectedValueOnce(new Error('Timeout'));

      await expect(apiClient.getBooks())
        .rejects
        .toMatchObject({
          status: 0,
          message: 'Network error or server unavailable'
        });
    });
  });
});
