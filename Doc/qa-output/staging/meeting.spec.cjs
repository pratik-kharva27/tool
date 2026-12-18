const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');

const origin = process.env.PUBLIC_ORIGIN;
const button = (page, name) => page.getByRole('button', { name, exact: true });
test.use({
  browserName: 'chromium',
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

async function signIn(browser, role) {
  const page = await browser.newPage({ permissions: ['camera', 'microphone'] });
  await page.goto(origin + '/login');
  await page.locator('input[type=email]').fill(process.env[role + '_EMAIL']);
  await page.locator('input[type=password]').fill(process.env[role + '_PASSWORD']);
  await button(page, 'Sign In').click();
  await expect(page).toHaveURL(origin + '/dashboard', { timeout: 15000 });
  return page;
}

async function verifyRemoteStream(page) {
  const remote = page.locator('.video-grid video').nth(1);
  await expect(remote).toBeVisible({ timeout: 25000 });
  // The first tile is the local preview. Require incoming frames on the second.
  await expect.poll(() => remote.evaluate(video => {
    const audio = video.srcObject?.getAudioTracks()[0];
    return video.videoWidth > 0 && video.currentTime > 0 &&
      audio?.readyState === 'live' && !audio.muted;
  }), { timeout: 25000 }).toBe(true);
  const first = await remote.evaluate(video => video.getVideoPlaybackQuality().totalVideoFrames);
  await expect.poll(() => remote.evaluate(video => video.getVideoPlaybackQuality().totalVideoFrames))
    .toBeGreaterThan(first);
}

test('two participants exchange media and chat on staging', async ({ browser }) => {
  test.setTimeout(150000);
  if (!origin || new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin ||
      process.env.STAGING_TEST_ORIGIN !== origin) throw Error('Set both origins to the intended HTTPS staging origin');
  for (const key of ['HOST_EMAIL', 'HOST_PASSWORD', 'GUEST_EMAIL', 'GUEST_PASSWORD']) {
    if (!process.env[key]) throw Error('Missing ' + key);
  }
  expect(process.env.HOST_EMAIL).not.toBe(process.env.GUEST_EMAIL);
  const host = await signIn(browser, 'HOST');
  const guest = await signIn(browser, 'GUEST');
  const tag = 'qa-' + randomUUID();
  const password = randomUUID();
  try {
    await host.goto(origin + '/files');
    const name = tag + '.txt';
    const row = host.getByRole('row').filter({ hasText: name });
    await host.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(tag) });
    await expect(row).toBeVisible();
    try {
      const download = host.waitForEvent('download');
      await button(row, 'Download').click();
      expect(await readFile(await (await download).path(), 'utf8')).toBe(tag);
    } finally {
      host.once('dialog', dialog => dialog.accept());
      await button(row, 'Move to recycle bin').click();
      await expect(row).toHaveCount(0);
      await host.getByLabel('File location').selectOption('bin');
      await expect(row).toBeVisible();
      host.once('dialog', dialog => dialog.accept());
      await button(row, 'Delete permanently').click();
      await expect(row).toHaveCount(0);
    }
    await host.goto(origin + '/meeting/new');
    await host.getByPlaceholder('Meeting title (optional)').fill(tag);
    await host.getByPlaceholder('Password (optional)', { exact: true }).fill(password);
    const created = host.waitForResponse(r => r.url() === origin + '/api/meetings' && r.request().method() === 'POST');
    await button(host, 'Create Meeting').click();
    const response = await created;
    expect(response.status()).toBe(201);
    const { meetingCode } = await response.json();
    for (const page of [host, guest]) {
      await page.goto(origin + '/meeting/join');
      await page.getByPlaceholder(/Enter meeting code/).fill(meetingCode);
      await button(page, 'Join Meeting').click();
      await page.getByPlaceholder('Meeting password', { exact: true }).fill(password);
      await button(page, 'Join Meeting').click();
      await expect(button(page, 'Leave')).toBeVisible({ timeout: 15000 });
      await button(page, 'Chat').click();
    }
    await Promise.all([verifyRemoteStream(host), verifyRemoteStream(guest)]);
    for (const [sender, receiver, message] of [[host, guest, tag], [guest, host, tag + '-reply']]) {
      const input = sender.getByPlaceholder('Type a message...');
      await input.fill(message);
      await input.press('Enter');
      await expect(receiver.getByText(message, { exact: true })).toBeVisible();
    }
    for (const page of [guest, host]) {
      await button(page, 'Leave').click();
      await expect(page).toHaveURL(origin + '/dashboard');
    }
  } finally {
    await Promise.all([host.close(), guest.close()]);
  }
});
