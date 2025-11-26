/**
 * Jest Configuration
 * Configures Jest for testing browser-based ES6 modules
 */

module.exports = {
  // Test environment
  testEnvironment: 'jsdom',

  // jsdom options
  testEnvironmentOptions: {
    url: 'http://localhost/'
  },

  // Transform ES6 modules (if needed)
  transform: {},

  // File extensions Jest will look for
  moduleFileExtensions: ['js', 'json'],

  // Test match patterns
  testMatch: [
    '**/src/assets/js/**/*.test.js',
    '**/__tests__/**/*.js'
  ],

  // Coverage configuration
  collectCoverageFrom: [
    'src/assets/js/**/*.js',
    '!src/assets/js/**/*.test.js',
    '!src/assets/js/pages/**/*', // Exclude page-specific scripts
    '!src/assets/js/plugins/**/*' // Exclude third-party plugins
  ],

  // Coverage thresholds
  coverageThreshold: {
    global: {
      branches: 50,
      functions: 50,
      lines: 50,
      statements: 50
    }
  },

  // Setup files to run before tests
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // Module name mapper for static assets
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/__mocks__/styleMock.js',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js'
  },

  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build/'
  ],

  // Verbose output
  verbose: true
};
