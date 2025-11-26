/**
 * Jest Setup File
 * Runs before each test file
 */

// Create localStorage mock
const localStorageMock = (() => {
  let store = {};

  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
    get _store() {
      return store;
    },
    set _store(value) {
      store = value;
    }
  };
})();

// Replace global localStorage
Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
  writable: true
});

// Mock window.location properly - prevent JSDOM navigation errors
// Store the href value
global.__mockLocationHref__ = 'http://localhost/';

// Try to redefine href property on location object
try {
  delete window.location.href;
  Object.defineProperty(window.location, 'href', {
    configurable: true,
    enumerable: true,
    get() {
      return global.__mockLocationHref__;
    },
    set(value) {
      // Handle relative URLs
      if (value && (value.startsWith('http://') || value.startsWith('https://'))) {
        global.__mockLocationHref__ = value;
      } else if (value) {
        global.__mockLocationHref__ = 'http://localhost/' + value.replace(/^\//, '');
      }
    }
  });
} catch (e) {
  console.warn('Could not mock window.location.href:', e.message);
}

// Export reset function
global.resetMockLocation = () => {
  global.__mockLocationHref__ = 'http://localhost/';
};

// Suppress JSDOM navigation errors
const originalConsoleError = console.error;
console.error = (...args) => {
  const errorMessage = args[0]?.toString() || '';
  if (errorMessage.includes('Not implemented: navigation')) {
    return; // Suppress navigation errors
  }
  originalConsoleError.apply(console, args);
};

// Clear all mocks before each test
beforeEach(() => {
  localStorageMock._store = {};
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  localStorageMock.removeItem.mockClear();
  localStorageMock.clear.mockClear();

  // Reset window.location.href
  global.resetMockLocation();
});

