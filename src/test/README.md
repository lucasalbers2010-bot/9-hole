# Test Files

This directory contains unit tests for the 9-Hole game application.

## Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests for a specific file
npm run test validation.test.ts
```

## Test Structure

- `setup.ts` - Global test setup and configuration
- `validation.test.ts` - Tests for input validation utilities
- `gameLogic.test.ts` - Tests for core game logic functions

## Writing Tests

When writing new tests:

1. Follow the existing structure with `describe` and `it` blocks
2. Use descriptive test names that explain what's being tested
3. Test both happy paths and edge cases
4. Include tests for error conditions
5. Keep tests isolated and independent

## Coverage Goals

- Aim for >80% code coverage
- Critical paths should have 100% coverage
- All validation logic should be thoroughly tested
- Game scoring calculations must be tested exhaustively
