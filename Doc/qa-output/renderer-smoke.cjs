const { JSDOM } = require('../frontend/node_modules/jsdom');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../desktop/windows/renderer');
const manifest = require(path.join(root, 'asset-manifest.json'));
const endpoint = require(path.join(root, 'endpoint.json')).origin;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const bundle = read(manifest.files['main.js']);
assert(bundle.includes(endpoint));
const dom = new JSDOM(read('index.html'), {
  url: 'https://renderer.invalid/index.html#/files',
  runScripts: 'outside-only', pretendToBeVisual: true,
});
const w = dom.window;
w.TextEncoder = TextEncoder;
w.TextDecoder = TextDecoder;
w.eval(bundle);
setTimeout(() => {
  try {
    assert.equal(w.location.hash, '#/login');
    assert(w.document.querySelector('form input[type=email]'));
    assert(w.document.querySelector('form input[type=password]'));
    console.log('PASS desktop renderer assets, configured origin, protected hash route and login form');
  } finally {
    w.close();
  }
}, 1000);
