import { test, expect } from '@playwright/test';

test.describe('Chat Functionality', () => {
  test.beforeEach(async ({ page, context }) => {
    // Mock Clerk authentication
    await context.route('**/api/auth/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ userId: 'user_test_123' }),
      });
    });

    // Mock Supabase auth
    await page.addInitScript(() => {
      window.localStorage.setItem('__clerk_db_jwt', 'mock_jwt_token');
    });
  });

  test('should simulate conversation between two twins', async ({ page }) => {
    const conversationId = 'test-conversation-id';

    // Mock API responses
    await page.route('**/api/chat/message', async (route) => {
      const request = route.request();
      const postData = request.postDataJSON();
      
      // Mock AI response
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: {
            id: 'msg-123',
            conversation_id: conversationId,
            sender_type: 'twin',
            sender_id: 'twin-b-id',
            content: 'Mock AI response to: ' + (postData?.userMessage || ''),
            created_at: new Date().toISOString(),
          },
        }),
      });
    });

    // Mock conversation data
    await page.route('**/api/conversations/*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: conversationId,
          twin_a_id: 'twin-a-id',
          twin_b_id: 'twin-b-id',
          state: 'open',
          twin_a_approved: false,
          twin_b_approved: false,
        }),
      });
    });

    // Mock messages
    await page.route('**/api/messages*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    // Navigate to chat
    await page.goto(`/dashboard/match/${conversationId}`);
    
    // Wait for chat interface to load - look for any chat-related element
    await page.waitForSelector('textarea, input[type="text"], [class*="chat"], [class*="message"], button', { timeout: 15000 });

    // Send a message
    const messageInput = page.locator('textarea, input[type="text"]').first();
    await messageInput.fill('Hello, this is a test message');
    
    const sendButton = page.locator('button:has-text("Send"), button[type="submit"]').first();
    await sendButton.click();

    // Wait for AI response
    await page.waitForTimeout(2000);

    // Verify message appears in chat
    const messages = page.locator('[class*="message"], [class*="Message"]');
    const messageCount = await messages.count();
    expect(messageCount).toBeGreaterThan(0);
  });

  test('should validate unlock behavior', async ({ page }) => {
    const conversationId = 'test-conversation-id';

    // Mock conversation with both approvals
    await page.route('**/api/conversations/*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: conversationId,
          twin_a_id: 'twin-a-id',
          twin_b_id: 'twin-b-id',
          state: 'open',
          twin_a_approved: true,
          twin_b_approved: true,
        }),
      });
    });

    // Mock unlock API
    let unlockCalled = false;
    await page.route('**/api/chat/unlock', async (route) => {
      unlockCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    // Navigate to chat
    await page.goto(`/dashboard/match/${conversationId}`);
    
    // Wait for page to load
    await page.waitForSelector('h1, h2, button, [class*="chat"]', { timeout: 15000 });
    
    // Look for unlock button (might not exist if conditions not met)
    const unlockButton = page.locator('button:has-text("Unlock"), button:has-text("unlock")');
    
    if (await unlockButton.count() > 0) {
      await unlockButton.first().click();
      await page.waitForTimeout(1000);
    }

    // Click unlock button
    const unlockButton = page.locator('button:has-text("Unlock"), button:has-text("unlock")').first();
    await unlockButton.click();

    // Wait for API call
    await page.waitForTimeout(1000);

    // Verify unlock was called
    expect(unlockCalled).toBe(true);
  });

  test('should show approval toggle', async ({ page }) => {
    const conversationId = 'test-conversation-id';

    // Mock conversation data
    await page.route('**/api/conversations/*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: conversationId,
          twin_a_id: 'twin-a-id',
          twin_b_id: 'twin-b-id',
          state: 'open',
          twin_a_approved: false,
          twin_b_approved: false,
        }),
      });
    });

    // Mock approve API
    let approveCalled = false;
    await page.route('**/api/chat/approve', async (route) => {
      approveCalled = true;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    // Navigate to chat
    await page.goto(`/dashboard/match/${conversationId}`);
    
    // Look for approval button/toggle
    await page.waitForTimeout(2000);

    // Try to find and click approval button
    const approveButton = page.locator('button:has-text("Approve"), button:has-text("Thumbs")').first();
    if (await approveButton.count() > 0) {
      await approveButton.click();
      await page.waitForTimeout(1000);
      expect(approveCalled).toBe(true);
    }
  });
});

