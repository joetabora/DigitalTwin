# Testing Guide

This project uses Playwright for E2E tests and Vitest for API unit tests.

## Setup

### Install Dependencies

```bash
pnpm install
```

### Install Playwright Browsers

```bash
pnpm exec playwright install chromium
```

Or install all browsers:

```bash
pnpm exec playwright install
```

## Running Tests

### Unit Tests (Vitest)

Run all unit tests:

```bash
pnpm test
```

Run tests in watch mode:

```bash
pnpm test --watch
```

Run tests with UI:

```bash
pnpm test:ui
```

**Note**: Unit tests exclude E2E test files automatically via Vitest config.

### E2E Tests (Playwright)

**Important**: E2E tests must be run separately from unit tests. They will not run with `pnpm test`.

Run all E2E tests:

```bash
pnpm test:e2e
```

Run E2E tests in headed mode (see browser):

```bash
pnpm test:e2e:headed
```

Run E2E tests with UI:

```bash
pnpm test:e2e:ui
```

Run specific test file:

```bash
pnpm exec playwright test e2e/onboarding-wizard.spec.ts
```

**Note**: E2E tests require the dev server to be running. Playwright will start it automatically.

## Test Structure

### E2E Tests (`/e2e`)

- `onboarding-wizard.spec.ts` - Tests the training wizard flow
- `chat.spec.ts` - Tests chat functionality and unlock behavior

### Unit Tests (`/tests`)

- `api/training-submit.test.ts` - Tests `/api/training/submit` endpoint
- `api/stripe-webhook.test.ts` - Tests `/api/stripe/webhook` endpoint

## Mocking

### External Services

All external services are mocked in tests:

- **Hugging Face API** - Mocked in `tests/setup.ts`
- **OpenAI Moderation** - Mocked in `tests/setup.ts`
- **Supabase** - Mocked in `tests/setup.ts`
- **Clerk** - Mocked in `tests/setup.ts`
- **Stripe** - Mocked in individual test files

### E2E Test Mocks

E2E tests use Playwright's `page.route()` to mock API calls:

```typescript
await page.route('**/api/endpoint', async (route) => {
  await route.fulfill({
    status: 200,
    body: JSON.stringify({ data: 'mock' }),
  });
});
```

## Writing Tests

### E2E Test Example

```typescript
import { test, expect } from '@playwright/test';

test('should do something', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.locator('h1')).toContainText('Dashboard');
});
```

### Unit Test Example

```typescript
import { describe, it, expect } from 'vitest';

describe('API Endpoint', () => {
  it('should return success', async () => {
    const response = await POST(request);
    expect(response.status).toBe(200);
  });
});
```

## CI/CD

### GitHub Actions

Example workflow:

```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
      - run: pnpm install
      - run: pnpm test
      - run: pnpm exec playwright install --with-deps
      - run: pnpm test:e2e
```

## Troubleshooting

### Tests fail with authentication errors

- Ensure mocks are properly set up in `tests/setup.ts`
- Check that Clerk mocks return valid user IDs

### E2E tests timeout

- Increase timeout in `playwright.config.ts`
- Check that dev server is running on port 3000
- Verify API mocks are working correctly

### Unit tests fail with module errors

- Ensure all dependencies are installed
- Check that mocks are imported correctly
- Verify Vitest config is correct

## Test Coverage

To generate coverage reports:

```bash
pnpm test --coverage
```

## Best Practices

1. **Mock external services** - Never call real APIs in tests
2. **Isolate tests** - Each test should be independent
3. **Use descriptive names** - Test names should explain what they test
4. **Keep tests fast** - Use mocks and avoid real I/O
5. **Test user flows** - E2E tests should test real user scenarios

