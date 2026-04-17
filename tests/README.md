# Todo Global - Test Suite

## How to Run
1. Install dependencies: `npm install vitest jsdom`
2. Run tests: `npm test` or `npx vitest`

## Test Coverage
- **app.test.js**: Unit tests for frontend functionality including:
  - Multilingual text translation system
  - Task list rendering (empty state, normal tasks, completed tasks)
  - Accessibility features and ARIA label updates

- **api.test.js**: Tests for Supabase API integration including:
  - Task fetching with user filtering
  - Task creation, update, and deletion operations
  - User profile and language preference queries
  - Error handling and response processing

The tests mock the Supabase client to verify correct query construction and parameter usage without making actual API calls.