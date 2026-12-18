const assert = require('node:assert/strict');
const origin = process.env.PUBLIC_ORIGIN;
async function verify() {
  assert(origin && new URL(origin).protocol === 'https:' && new URL(origin).origin === origin,
    'Set PUBLIC_ORIGIN to the HTTPS site origin without a trailing slash');
  const read = async path => {
    const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200, path + ' returned HTTP ' + response.status);
    return response;
  };
  assert.equal((await (await read('/health')).json()).status, 'ok');
  const html = await (await read('/login')).text();
  const main = html.match(/src="(\/static\/js\/main\.[a-z0-9]+\.js)"/);
  assert(main, 'Expected compiled React login page');
  const asset = await read(main[1]);
  assert.match(asset.headers.get('content-type') || '', /javascript/);
  assert((await asset.text()).length > 0);
  console.log('PASS HTTPS health, login deep link and compiled JavaScript');
}
verify().catch(error => { console.error(error.message); process.exitCode = 1; });
