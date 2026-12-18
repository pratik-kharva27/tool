const { JSDOM } = require('../frontend/node_modules/jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
process.chdir(__dirname);
const frames = require('./build/screens.json');
const {window} = new JSDOM(fs.readFileSync('UI-walkthrough.html', 'utf8'), {runScripts:'dangerously'});
try {
  for (const frame of frames) {
    assert.equal(window.document.querySelector('h1').textContent, frame.title);
    window.document.querySelector('#next').click();
  }
  assert.equal(window.document.querySelectorAll('ol li').length, require('./results.json').length);
  console.log('PASS walkthrough navigation and test count across', frames.length, 'frames');
} finally {
  window.close();
}
