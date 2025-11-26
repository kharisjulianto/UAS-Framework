
# Library Mini UI - Frontend

A modern library management system frontend built with the Taplox admin template, Bootstrap 5, and vanilla JavaScript.

## Quick Start

### Prerequisites
- Node.js v14 or higher
- npm package manager
- Gulp CLI: `npm install --global gulp-cli`

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start development server:
   ```bash
   gulp
   ```

The application will open at `http://localhost:3000`.

## Available Commands

- `gulp` - Start development server with live reload
- `gulp build` - Build production assets to `dist/` folder
- `npm test` - Run Jest unit tests
- `npm run test:e2e` - Run Cypress E2E tests (headless)
- `npm run test:e2e:open` - Open Cypress Test Runner

## Testing

### Unit Tests (Jest)
```bash
npm test
```

Tests are located in `tests/unit/`:
- `books.test.js` - Books management logic tests
- `members.test.js` - Members management logic tests

### E2E Tests (Cypress)
```bash
npm run test:e2e:open  # Interactive mode
npm run test:e2e       # Headless mode
```

Tests are located in `tests/cypress/e2e/`:
- `auth.cy.js` - Authentication flow tests
- `books.cy.js` - Books CRUD and borrow tests
- `members.cy.js` - Members CRUD tests

## Project Structure

```
src/
├── auth-login.html          # Login page
├── index.html               # Dashboard
├── books.html               # Book management
├── members.html             # Member management
├── assets/
│   ├── js/
│   │   ├── api.js          # API client
│   │   ├── auth.js         # Authentication module
│   │   ├── toast.js        # Toast notifications
│   │   └── pages/
│   │       ├── books.js    # Books page logic
│   │       └── members.js  # Members page logic
│   ├── scss/
│   │   ├── style.scss      # Main styles
│   │   └── components/
│   │       └── _custom_colors.scss
│   └── images/
│       └── logo-dark.svg   # Dark mode logo
└── partials/
    ├── sidebar.html         # Navigation sidebar
    ├── topbar.html          # Top bar with logout
    └── ...
```

## API Configuration

The API base URL is configured in `src/assets/js/api.js`:

```javascript
const API_CONFIG = {
  baseURL: 'http://127.0.0.1:8000',
  timeout: 10000
};
```

Update this for different environments.

## Custom Color Palette

The application uses a custom color palette defined in `src/assets/scss/components/_custom_colors.scss`. The palette is automatically integrated with Bootstrap's theming system.

## Authentication

The app uses token-based authentication. The AUTH module provides:
- `AUTH.requireAuth()` - Protect pages (redirect if not authenticated)
- `AUTH.logout()` - Clear session and redirect to login
- `AUTH.isAuthenticated()` - Check auth status

## Build Process

Gulp handles:
- SCSS compilation to CSS
- JavaScript bundling
- Asset minification
- Live reload with BrowserSync
- File watching for changes

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### Gulp command not found
```bash
npm install --global gulp-cli
```

### Module not found errors
```bash
rm -rf node_modules package-lock.json
npm install
```

### API connection errors
Ensure Django API is running on `http://127.0.0.1:8000/` and CORS is properly configured.

---

**Based on**: Taplox Admin Template  
**Version**: 1.0.0
