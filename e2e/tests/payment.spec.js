const { test, expect } = require('@playwright/test');

test.describe('Payment / UPI flow', () => {
  test('verify UPI and complete mock payment', async ({ page, baseURL }) => {
    // Navigate to the payment page
    await page.goto('/payment');

    // Select UPI payment method
    await page.locator('input[name="payment"][value="upi"]').check();

    // Click Google Pay gateway
    await page.locator('text=Google Pay').click();

    // Fill UPI ID
    await page.fill('input[placeholder="name@upi"]', 'alice@upi');

    // Intercept verify-upi request and assert response
    const [verifyResp] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/ai/verify-upi') && resp.status() === 200),
      page.click('button:has-text("Verify UPI")')
    ]);

    const verifyJson = await verifyResp.json();
    expect(verifyJson).toHaveProperty('verified', true);

    // Proceed to confirmation
    await page.click('button.proceed-button');

    // Confirm modal should appear
    await expect(page.locator('.modal')).toBeVisible();

    // Intercept process-payment request
    const [processResp] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/ai/process-payment') && resp.status() === 200),
      page.click('button:has-text("Confirm Payment")')
    ]);

    const processJson = await processResp.json();
    expect(processJson).toHaveProperty('success', true);
    expect(processJson).toHaveProperty('txId');

    // Success popup should be visible
    await expect(page.locator('.success-popup')).toBeVisible();
    await expect(page.locator('.success-popup')).toContainText('Payment Successful');
  });
});
