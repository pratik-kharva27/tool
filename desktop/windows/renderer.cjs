const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const target = process.env.PUBLIC_ORIGIN;
if (!target || new URL(target).protocol !== 'https:' || new URL(target).origin !== target) {
  throw Error('PUBLIC_ORIGIN must be an HTTPS origin without path, credentials or trailing slash');
}
const frontend = path.resolve(__dirname, '../../frontend');
const output = path.join(__dirname, 'renderer');
const result = spawnSync(process.execPath, [require.resolve('react-scripts/scripts/build', { paths: [frontend] })], {
  cwd: frontend, stdio: 'inherit', env: {
    ...process.env, BUILD_PATH: output, PUBLIC_URL: '/', GENERATE_SOURCEMAP: 'false',
    REACT_APP_API_URL: target, REACT_APP_WS_URL: target, REACT_APP_DESKTOP: 'true',
  },
});
if (result.status !== 0) throw result.error || Error('Renderer compilation failed');
const manifest = require('./renderer/asset-manifest.json');
for (const file of ['index.html', ...manifest.entrypoints]) {
  if (!fs.statSync(path.join(output, file)).isFile()) throw Error('Missing renderer asset ' + file);
}
fs.writeFileSync(path.join(output, 'endpoint.json'), JSON.stringify({ origin: target }));
