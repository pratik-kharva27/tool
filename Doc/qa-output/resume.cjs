const fs = require('node:fs');
const crypto = require('node:crypto');

module.exports = async ({ base, token, check, call }) => {
  const source = fs.readFileSync('../frontend/src/services/upload.js', 'utf8')
    .replace(/^import .*$/m, '').replace('export async function', 'async function');
  const cache = new Map();
  const headers = { Authorization: 'Bearer ' + token };
  const indices = [];
  const client = {
    post: async (url, body) => ({data: await call(url.slice(1), body, 201)}),
    get: async url => ({data: await call(url.slice(1))}),
    put: async (url, body, options) => {
      indices.push(url.split('/').pop());
      const res = await fetch(base + '/api' + url, {
        method: 'PUT', body, headers: {...headers, ...options.headers}, signal: options.signal
      });
      if (!res.ok) throw Error(await res.text());
      return { data: await res.json() };
    }
  };
  const upload = new Function('api', 'localStorage', 'window', source + '\nreturn uploadFile;')(
    client, { getItem: k => cache.get(k), setItem: (k,v) => cache.set(k,v), removeItem: k => cache.delete(k) },
    { crypto: crypto.webcrypto });
  const bytes = Buffer.alloc(8388625, 42);
  bytes.write('last part', 8388608);
  const file = Object.assign(new Blob([bytes]), {name:'sample.bin'});
  const controller = new AbortController();
  try {
    await upload(file, 'user', '', percent => { if (percent > 0) controller.abort(); }, controller.signal);
  } catch (err) {
    if (err.name !== 'AbortError') throw err;
  }
  check('interruption retains resume key', cache.size === 1 && controller.signal.aborted);
  const url = base + '/api/files/upload/' + [...cache.values()][0];
  const put = body => fetch(url + '/0', {method:'PUT', body, headers:{...headers,'Content-Type':'application/octet-stream'}});
  check('wrong chunk length rejected', (await put('wrong')).status === 409);
  check('duplicate chunk accepted once', (await (await put(bytes.subarray(0,8388608))).json()).nextIndex === 1);
  indices.length = 0;
  const id = await upload(file, 'user', '', () => {}, new AbortController().signal);
  check('resume sends only remaining part', indices.join() === '1' && !cache.size);
  const result = await fetch(base + '/api/files/' + id + '/download', {headers});
  check('resumed download byte equality', result.ok && Buffer.from(await result.arrayBuffer()).equals(bytes));
  await call('files/' + id, undefined, 200, 'DELETE');
  await call('files/' + id + '?permanent=true', undefined, 200, 'DELETE');
  const other = await call('files/upload/start', {fileName:'cancel.txt',totalSize:20},201);
  await call('files/upload/' + other.uploadId, undefined, 204, 'DELETE');
  await call('files/upload/' + other.uploadId + '/progress', undefined,404);
};
