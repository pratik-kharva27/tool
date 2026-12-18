const { test, expect, _electron } = require('@playwright/test');
const { existsSync } = require('node:fs');

test('installed Windows client opens the bundled login and reaches staging', async () => {
  const executablePath = process.env.INSTALLED_CLIENT;
  const origin = process.env.PUBLIC_ORIGIN;
  if (!executablePath || !existsSync(executablePath)) throw Error('Set INSTALLED_CLIENT to the installed application executable');
  if (!origin || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin ||
      process.env.STAGING_TEST_ORIGIN !== origin) throw Error('Set both staging origins');
  const application = await _electron.launch({ executablePath });
  try {
    const page = await application.firstWindow();
    await expect(page).toHaveURL('remoteconnect://client/index.html#/login');
    await page.locator('input[type=email]').fill(process.env.HOST_EMAIL);
    await page.locator('input[type=password]').fill(process.env.HOST_PASSWORD);
    const login = page.waitForResponse(r => r.url() === origin + '/api/auth/login' && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Sign In' }).click();
    expect((await login).status()).toBe(200);
    await expect(page).toHaveURL('remoteconnect://client/index.html#/dashboard');
  } finally {
    await application.close();
  }
});
