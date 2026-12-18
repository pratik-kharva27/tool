const fs = require('fs'),
  path = require('path'),
  {
    spawn
  } = require('child_process'),
  mysql = require('../backend/node_modules/mysql2/promise'),
  express = require('../backend/node_modules/express');
process.chdir(__dirname);
const wait = n => new Promise(r => setTimeout(r, n)),
  run = Date.now(),
  results = [];
function check(name, ok, detail = '') {
  console.log(ok ? 'PASS' : 'FAIL', name, detail);
  results.push({
    name,
    ok: !!ok,
    detail
  });
  fs.writeFileSync('results.json', JSON.stringify(results, null, 2));
}
let db, api, web, sql, chrome;
async function main() {
  const port = 33877;
  sql = spawn('C:/Program Files/MySQL/MySQL Server 8.0/bin/mysqld.exe', ['--no-defaults', '--console', '--bind-address=127.0.0.1', '--mysqlx=0', '--port=' + port, '--datadir=' + path.resolve('db')], {
    stdio: 'inherit',
    windowsHide: true
  });
  for (let i = 0; i < 100; i++) {
    await wait(500);
    if (sql.exitCode !== null) throw Error('mysql stopped');
    try {
      db = await mysql.createConnection({
        host: '127.0.0.1',
        port,
        user: 'root',
        multipleStatements: true
      });
      break;
    } catch {}
  }
  if (!db) throw Error('db timeout');
  const name = 'qa' + run;
  const [[server]] = await db.query('SELECT @@datadir AS folder');
  if (path.resolve(server.folder).toLowerCase() !== path.resolve('db').toLowerCase()) {
    db.destroy();
    db = null;
    throw Error('Unexpected database directory');
  }
  await db.query('CREATE DATABASE ' + name + '; USE ' + name);
  const { migrate } = require('../backend/db/migrate');
  await migrate(db);
  await migrate(db);
  check('migration', (await db.query('SHOW TABLES'))[0].length === 31);
  check('migration applied once', (await db.query('SELECT * FROM schema_migrations'))[0].length === 8);
  Object.assign(process.env, { NODE_ENV: 'test', SEED_EMAIL: 'seed@example.com', SEED_PASSWORD: crypto.randomUUID() });
  const seed = require('../backend/db/seed');
  await seed(db);
  await seed(db);
  check('seed idempotent', (await db.query('SELECT id FROM users'))[0].length === 1);
  const app = express();
  const [[seedUser]]=await db.execute('SELECT id FROM users LIMIT 1');
  const testOrg=crypto.randomUUID();
  await db.execute("INSERT INTO organizations(id,name,owner_id) VALUES (?,'QA Gateway',?)",[testOrg,seedUser.id]);
  await db.execute('UPDATE users SET org_id=? WHERE id=?',[testOrg,seedUser.id]);
  const gateway=require('node:crypto').generateKeyPairSync('rsa',{modulusLength:2048});
  const mailbox=new Map();
  app.post('/test-mail',express.json(),(req,res)=>{
    mailbox.set(req.body.to,req.body.text.match(/[0-9]{8}/)[0]);res.sendStatus(204);
  });
  app.use(express.static('build'));
  app.get('*', (req, res) => res.sendFile(path.resolve('build/index.html')));
  web = app.listen(3000, '127.0.0.1');
  api = spawn(process.execPath, ['../backend/src/server.js'], {
    windowsHide: true,
    stdio: ['ignore', 'inherit', 'inherit'],
    env: {
      ...process.env,
      PORT: 3001,
      MAIL_RELAY_URL:'http://127.0.0.1:3000/test-mail',MAIL_RELAY_KEY:crypto.randomUUID(),
      SSO_BINDINGS:JSON.stringify([{subject:'qa-member',userId:seedUser.id,organizationId:testOrg}]),
      SSO_PUBLIC_KEY:gateway.publicKey.export({format:'pem',type:'spki'}),SSO_ISSUER:'qa-gateway',SSO_AUDIENCE:'qa-app',
      ENABLE_DESKTOP: 'true',
      DB_HOST: '127.0.0.1',
      DB_PORT: port,
      DB_USER: 'root',
      DB_PASSWORD: '',
      DB_NAME: name,
      JWT_SECRET: crypto.randomUUID(),
      JWT_REFRESH_SECRET: crypto.randomUUID(),
      REDIS_PORT: 33999,
      UPLOAD_DIR: path.resolve('uploads')
    }
  });
  const base = 'http://127.0.0.1:3001';
  for (let i = 0; i < 600; i++) {
    await wait(500);
    if (api.exitCode !== null) throw Error('API stopped');
    try {
      if ((await fetch(base + '/health')).ok) break;
    } catch {}
  }
  check('health', (await fetch(base + '/health')).ok);
  const clientOrigin = 'remoteconnect://client';
  const options = await fetch(base + '/api/auth/login', {
    method: 'OPTIONS', headers: { Origin: clientOrigin, 'Access-Control-Request-Method': 'POST' },
  });
  check('desktop origin accepted for login', options.ok && options.headers.get('access-control-allow-origin') === clientOrigin);
  let token = '';
  async function call(url, data, status = 200, method = data ? 'POST' : 'GET') {
    const form = data instanceof FormData;
    const res = await fetch(base + '/api/' + url, {
      method,
      headers: {
        ...(!form && {
          'Content-Type': 'application/json'
        }),
        ...(token && {
          Authorization: 'Bearer ' + token
        })
      },
      body: form ? data : JSON.stringify(data),
      signal: AbortSignal.timeout(15000)
    });
    const body = await res.text();
    let obj;
    try {
      obj = JSON.parse(body);
    } catch {
      obj = body;
    }
    check(method + ' ' + url, res.status === status, res.status + ' ' + (obj.error || ''));
    return obj;
  }
  const user = {
    email: 'qa' + run + '@example.com',
    password: 'Synthetic-' + run,
    firstName: 'Test',
    lastName: 'One',
    organizationName: 'QA'
  };
  await call('auth/register', {}, 400);
  await call('auth/register', user, 201);
  await call('auth/register', user, 409);
  const second = {
    ...user,
    email: 'second' + user.email,
    firstName: 'Second',
    organizationName: ''
  };
  const guestAccount = await call('auth/register', second, 201);
  const [[registration]]=await db.execute('SELECT password_hash FROM users WHERE email=?',[user.email]);
  check('registered password stored as valid bcrypt hash',
    registration.password_hash!==user.password && await require('../backend/node_modules/bcrypt').compare(user.password,registration.password_hash));
  const auth = await call('auth/login', user);
  token = auth.accessToken;
  if (!token) return;
  const refreshed = await call('auth/refresh', { refreshToken: auth.refreshToken });
  check('refresh returned access and refresh tokens', Boolean(refreshed.accessToken && refreshed.refreshToken));
  const [[owner]] = await db.execute('SELECT org_id FROM users WHERE email=?', [user.email]);
  await db.execute('UPDATE users SET org_id=? WHERE email=?', [owner.org_id, second.email]);
  await call('account/verify/request',{},202);
  await call('account/verify/confirm',{code:mailbox.get(user.email)},204);
  check('mail verification saved',(await call('account/status')).verified);
  await call('account/verify/confirm',{code:mailbox.get(user.email)},400);
  await call('organization/plan',{target:'pro'},204);
  check('plan request pending',(await call('organization')).pending?.target==='pro');
  await call('organization/plan',{target:'withdraw'},204);
  check('plan request withdrawn',!(await call('organization')).pending);
  const organization = await call('organization');
  const teammate = organization.members?.find(person => person.email === second.email);
  check('organization lists member', Boolean(teammate));
  if (teammate) {
    await call('organization/members/' + teammate.id, { role: 'manager' }, 204, 'PATCH');
    const updated = await call('organization');
    check('role update and audit', updated.members.some(m => m.id === teammate.id && m.role === 'manager') &&
      updated.activity.some(e => e.action === 'role_changed'));
    await call('organization/members/' + teammate.id, { role: 'member' }, 204, 'PATCH');
  }
  const item = await call('sessions/book', { label: 'Studio computer' }, 201);
  await call('sessions/book', { label: 'Studio computer' }, 409);
  await call('sessions/book/' + item.id, { favorite: true }, 204, 'PATCH');
  check('favorite saved', (await call('sessions/book')).entries?.[0]?.favorite === 1);
  await call('sessions/book/' + item.id, undefined, 204, 'DELETE');
  check('computer removed', (await call('sessions/book')).entries?.length === 0);
  const file = new FormData();
  file.append('file', new Blob(['qa bytes'], {
    type: 'text/plain'
  }), 'qa.txt');
  const f = await call('files/upload', file, 201);
  const third = await call('auth/register', {...second,email:'third'+user.email,firstName:'Third'},201);
  await db.execute('UPDATE users SET org_id=? WHERE id=?',[owner.org_id,third.user.id]);
  const direct = await call('conversations',{kind:'direct',people:[teammate.id]},201);
  const pathChat = 'conversations/'+direct.id;
  const posted = await call(pathChat,{body:'Project handover',mention:teammate.id,attachment:f.fileId},201);
  const pathPost = pathChat+'/'+posted.seq;
  const group = await call('conversations',{kind:'group',title:'Planning',people:[teammate.id,third.user.id]},201);
  const channel = await call('conversations',{kind:'channel',title:'News'},201);
  await call('conversations/'+group.id,{body:'Three members'},201);
  token=third.accessToken;
  const directory = await call('conversations');
  check('channel visible and private chat excluded',directory.rooms.some(r=>r.id===channel.id) && !directory.rooms.some(r=>r.id===direct.id));
  await call(pathChat,undefined,404);
  check('group message visible to third member',(await call('conversations/'+group.id)).posts[0].body==='Three members');
  await call('conversations/'+channel.id,{body:'Team announcement'},201);
  token=guestAccount.accessToken;
  check('channel message visible to colleague',(await call('conversations/'+channel.id)).posts[0].body==='Team announcement');
  check('mention badge before opening',(await call('conversations')).rooms.some(r=>r.id===direct.id && r.mentions===1 && r.unread===1));
  check('recipient attachment bytes',(await call(pathPost+'/file'))==='qa bytes');
  await call(pathPost+'/read',{},204);
  check('read clears mention',(await call('conversations')).rooms.some(r=>r.id===direct.id && !r.mentions && !r.unread));
  for (const emoji of ['like','heart','']) {
    await call(pathPost+'/react',{emoji},204);
    token=auth.accessToken;
    const thread=await call(pathChat);
    check('reaction '+(emoji||'removed'),thread.reactions.length===(emoji?1:0) && (thread.reactions[0]?.emoji||'')===emoji);
    token=guestAccount.accessToken;
  }
  await call(pathChat,{body:'Thanks for sharing'},201);
  token=auth.accessToken;
  const reopened=await call(pathChat);
  check('sender sees numeric receipt',reopened.members.some(m=>m.id===teammate.id && m.seen===posted.seq),reopened.members.map(m=>m.seen));
  check('sender sees reply',reopened.posts[1].body==='Thanks for sharing');
  const folder = await call('files/folders', { name: 'Project notes' }, 201);
  await call('files/' + f.fileId + '/folder', { folderId: folder.id }, 204, 'PATCH');
  const inFolder = await call('files?folder=' + folder.id);
  check('folder contains uploaded file', inFolder.files?.[0]?.folder_id === folder.id);
  const list = await call('files');
  check('uploaded file listed', !!f.fileId && JSON.stringify(list).includes(f.fileId));
  check('storage byte count', list.usage?.bytes === 8 && list.usage?.count === 1);
  if (f.fileId) {
    const downloaded=await call('files/' + f.fileId + '/download');
    check('download contents',downloaded==='qa bytes');
    const sha256=value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
    check('download integrity matches original and upload checksum',typeof downloaded==='string' &&
      sha256(downloaded)===sha256('qa bytes') && sha256(downloaded)===f.checksum);

  }
  const readers='files/library/folders/'+folder.id+'/readers';
  const shared='files/library/shared/'+folder.id;
  const sharedFile=shared+'/'+f.fileId;
  const manage='files/library/manage/'+f.fileId;
  await call(readers,{email:second.email},204);
  check('owner sees reader',(await call(readers)).some(p=>p.id===teammate.id));
  token=guestAccount.accessToken;
  check('recipient sees shared folder',(await call('files/library/shared')).some(d=>d.id===folder.id));
  check('recipient sees current file',(await call(shared)).some(v=>v.id===f.fileId));
  check('shared bytes match',(await call(sharedFile))==='qa bytes');
  token=auth.accessToken;
  await call('files/'+f.fileId+'/folder',{folderId:null},204,'PATCH');
  token=guestAccount.accessToken;
  await call(sharedFile,undefined,404);
  token=auth.accessToken;
  await call('files/'+f.fileId+'/folder',{folderId:folder.id},204,'PATCH');
  await call(readers+'/'+teammate.id,undefined,204,'DELETE');
  token=guestAccount.accessToken;
  await call(shared,undefined,404);
  await call(sharedFile,undefined,404);
  token=auth.accessToken;
  async function link() { return call(manage+'/links',{hours:1},201); }
  async function visit(item) { return fetch(base+'/api/shared/'+item.code); }
  const firstLink=await link();
  const valid=await visit(firstLink);
  check('public link downloads exact bytes',valid.ok && await valid.text()==='qa bytes');
  await call(manage+'/links/'+firstLink.id,undefined,204,'DELETE');
  check('revoked public link unavailable',(await visit(firstLink)).status===404);
  const expired=await link();
  await db.execute('UPDATE file_links SET expires_at=UTC_TIMESTAMP()-INTERVAL 1 SECOND WHERE id=?',[expired.id]);
  check('expired public link unavailable',(await visit(expired)).status===404);
  const beforeChange=await link();
  const replacement=new FormData();
  replacement.append('file',new Blob(['replacement'],{type:'text/plain'}),'qa.txt');
  await call(manage+'/versions',replacement,204);
  check('replacement revokes public links',(await visit(beforeChange)).status===404);
  check('replacement bytes',(await call('files/'+f.fileId+'/download'))==='replacement');
  check('usage includes older version',(await call('files')).usage.bytes===19);
  const history=await call(manage);
  check('one archived version',history.versions.length===1 && history.versions[0].size_bytes===8);
  await call(manage+'/versions/'+history.versions[0].id,{},204);
  check('version restore byte equality',(await call('files/'+f.fileId+'/download'))==='qa bytes');
  check('replacement retained after restore',(await call(manage)).versions[0].size_bytes===11);
  const binLink=await link();
  const s = await call('sessions', {
    targetDeviceId: 'synthetic-device',
    displayName: 'Test'
  }, 201);
  check('session generates a six-character code',/^[0-9A-F]{6}$/.test(s.accessCode));
  await call('sessions');
  if (s.sessionId) {
    await call('sessions/' + s.sessionId);
    const listener=require('../frontend/node_modules/socket.io-client').io(base,{auth:{token:guestAccount.accessToken},transports:['websocket']});
    try{
      for(let i=0;i<30&&!listener.connected;i++)await wait(100);
      token=guestAccount.accessToken;
      check('access code joins intended session',(await call('sessions/join',{accessCode:s.accessCode})).sessionId===s.sessionId);
      token=auth.accessToken;
      let received;
      listener.on('support:message',data=>{received=data;});
      await call('sessions/'+s.sessionId+'/messages',{text:'Can you hear me?'},204);
      for(let i=0;i<15&&!received;i++)await wait(100);
      check('support partner receives message',received?.session===s.sessionId&&received?.text==='Can you hear me?');
    }finally{listener.close();}
    await call('sessions/' + s.sessionId + '/end', {});
    await call('sessions/'+s.sessionId+'/messages',{text:'Session closed'},409);
  }
  const m = await call('meetings', {
      title: 'Normal', saveChat: true, waitingRoom: true
    }, 201),
    p = await call('meetings', {
      title: 'Protected',
      password: 'Test-Only'
    }, 201);
  await call('meetings');
  await call('meetings', { scheduledAt: '2001-01-01T00:00:00Z' }, 400);
  await call('meetings', { duration: -1 }, 400);
  const scheduledAt = new Date(Date.now() + 86400000).toISOString().replace(/\.\d+Z$/, '.000Z');
  const scheduled = await call('meetings', { scheduledAt, duration: 45, title: 'Tomorrow' }, 201);
  const upcoming = await call('meetings?upcoming=true');
  check('upcoming date round trip', upcoming.meetings?.length === 1 && upcoming.meetings[0].scheduled_at === scheduledAt &&
    upcoming.meetings[0].duration_minutes === 45 && upcoming.meetings[0].id === scheduled.meetingId);
  await call('meetings/join', {
    meetingCode: p.meetingCode,
    password: 'Test-Only'
  });
  await call('meetings/' + p.meetingId);
  const { io } = require('../frontend/node_modules/socket.io-client');
  const client = io(base, { auth: { token }, transports: ['websocket'], reconnectionDelay: 200 });
  try {
    let admissions = 0;
    client.on('connect', () => client.emit('meeting:join', { meetingId: p.meetingId, displayName: 'Test' }));
    client.on('meeting:participants', () => { admissions++; });
    for (let i = 0; i < 50 && !admissions; i++) await wait(100);
    check('socket admitted', admissions === 1);
    client.io.engine.close();
    for (let i = 0; i < 50 && admissions < 2; i++) await wait(100);
    check('socket rejoined after transport loss', admissions === 2);
    client.emit('meeting:leave', { meetingId: p.meetingId });
    await wait(500);
    const [[attendance]] = await db.execute('SELECT status FROM meeting_participants WHERE meeting_id=?', [p.meetingId]);
    check('explicit socket leave persisted', attendance?.status === 'left');
  } finally {
    client.disconnect();
  }
  await call('meetings/join', { meetingCode: p.meetingCode, password: 'Test-Only' });
  const [[member]] = await db.execute('SELECT status, left_at FROM meeting_participants WHERE meeting_id=?', [p.meetingId]);
  check('rejoin clears departure', member.status === 'active' && member.left_at === null);
  const recording = await call('meetings/' + p.meetingId + '/recording', {
    action: 'start'
  });
  await call('meetings/' + p.meetingId + '/recording', {
    action: 'stop', recordingId: recording.recordingId, bytes: 100
  });
  const archive=new FormData();
  archive.append('file',new Blob(['test-media'],{type:'video/webm'}),'meeting-'+recording.recordingId+'.webm');
  const video=await call('files/upload',archive,201);
  check('host library includes uploaded recording',(await call('meetings/library/recordings')).recordings.some(v=>v.id===video.fileId));
  await call('files/'+video.fileId,undefined,200,'DELETE');
  check('binned recording leaves library',!(await call('meetings/library/recordings')).recordings.length);
  await call('files/'+video.fileId+'?permanent=true',undefined,200,'DELETE');
  const webinar=await call('meetings',{title:'Live presentation',webinar:true},201);
  token=guestAccount.accessToken;
  const audience=await call('meetings/join',{meetingCode:webinar.meetingCode});
  check('webinar guest settings',audience.role==='participant'&&audience.settings.webinar);
  await call('meetings/join',{meetingCode:p.meetingCode,password:'Test-Only'});
  token=auth.accessToken;
  const sub=await call('meetings/'+p.meetingId+'/breakouts',{title:'Discussion',people:[teammate.id]},201);
  token=guestAccount.accessToken;
  check('breakout invitation listed',(await call('meetings/'+p.meetingId+'/breakouts')).some(r=>r.id===sub.id));
  check('breakout has main room return code',(await call('meetings/join',{meetingCode:sub.code})).settings?.parentCode===p.meetingCode);
  token=auth.accessToken;
  await call('meetings/'+sub.id+'/end',{});
  await call('meetings/'+webinar.meetingId+'/end',{});
  for (let i = 0; i < 240 && !fs.existsSync("build/index.html"); i++) await wait(1000);
  try {
    await browser(user, m, p, second);
  } catch (e) {
    console.log(e.message);
    check('DOM run complete', false);
  }
  for(const copy of (await call('meetings/library/recordings')).recordings){
    await call('files/'+copy.id,undefined,200,'DELETE');
    await call('files/'+copy.id+'?permanent=true',undefined,200,'DELETE');
  }
  const [[tools]] = await db.execute('SELECT notes, poll FROM meeting_tools WHERE meeting_id=?', [m.meetingId]);
  check('notes and single vote persisted', tools.notes === 'Meeting agenda' && tools.poll?.closed && Object.keys(tools.poll.votes).length === 1);
  const report = await call('meetings/' + m.meetingId + '/attendance');
  check('CSV contains two departures', typeof report === 'string' && report.split('\r\n').length === 3 && report.match(/"left"/g)?.length === 2);
  await call('files/' + f.fileId, undefined, 200, 'DELETE');
  check('deleted file absent', !JSON.stringify(await call('files')).includes(f.fileId));
  token=guestAccount.accessToken;
  await call(pathPost+'/file',undefined,404);
  token=auth.accessToken;
  check('trashed link unavailable',(await visit(binLink)).status===404);
  const bin = await call('files?bin=true');
  check('recycle bin contains deleted file', bin.files?.[0]?.id === f.fileId);
  await call('files/' + f.fileId + '/restore', {}, 204);
  check('restoring file keeps old link revoked',(await visit(binLink)).status===404);
  check('restored bytes match', (await call('files/' + f.fileId + '/download')) === 'qa bytes');
  await call('files/folders/' + folder.id, undefined, 204, 'DELETE');
  check('removing folder preserves file', (await call('files')).files?.[0]?.folder_id === null);
  await call('files/' + f.fileId, undefined, 200, 'DELETE');
  await call('files/' + f.fileId + '?permanent=true', undefined, 200, 'DELETE');
  check('permanent deletion frees space', (await call('files')).usage?.count === 0);
  await require('./resume.cjs')({ base, token, check, call });
  await call('meetings/' + m.meetingId + '/end', {});
  check('meeting persisted ended', (await db.execute('SELECT status FROM meetings WHERE id=?', [m.meetingId]))[0][0]?.status === 'ended');
  const resetEmail='third'+user.email;
  const newPass='New-'+crypto.randomUUID();
  await call('account/reset/request',{email:resetEmail},202);
  const payload={email:resetEmail,code:mailbox.get(resetEmail),password:newPass};
  await call('account/reset/confirm',payload,204);
  await call('account/reset/confirm',payload,400);
  check('reset login succeeds',Boolean((await call('auth/login',{email:resetEmail,password:newPass})).accessToken));
  const assertion=require('../backend/node_modules/jsonwebtoken').sign({sub:'qa-member'},gateway.privateKey,{
    issuer:'qa-gateway',audience:'qa-app',expiresIn:60,algorithm:'RS256'
  });
  const login=await fetch(base+'/api/auth/enterprise',{method:'POST',headers:{'X-Enterprise-Assertion':assertion}});
  check('test gateway signs in assigned member',login.ok&&(await login.json()).user?.id===seedUser.id);
  await call('auth/logout', {});
}
main().catch(e => {
  console.error(e.message, e.cause);
  process.exitCode = 1;
}).finally(async () => {
  chrome?.kill();
  api?.kill();
  web?.close();
  if (db) {
    await db.query('SHUTDOWN').catch(() => {});
    db.destroy();
  } else sql?.kill();
  if (results.some(r => !r.ok)) process.exitCode = 1;
  sql.once("exit", () => process.exit(process.exitCode || 0));
});
async function browser(user, m, p, second) {
  const {
    JSDOM
  } = require('../frontend/node_modules/jsdom');
  const html = fs.readFileSync('build/index.html', 'utf8'),
    bundle = fs.readFileSync('build' + JSON.parse(fs.readFileSync('build/asset-manifest.json')).files['main.js'], 'utf8');
  const pages = [];
  let sid;
  const frames = [];
  function capture(title, note) {
    if (!process.env.UI_TOUR) return;
    const root = sid.document.getElementById('root').cloneNode(true);
    root.querySelectorAll('input[type=password],input[type=email]').forEach(input => input.removeAttribute('value'));
    root.querySelectorAll('a').forEach(link => link.removeAttribute('href'));
    const markup = root.outerHTML.replaceAll(user.email, 'host@example.com').replaceAll(second.email, 'guest@example.com');
    frames.push({ title, note, markup });
    fs.writeFileSync('build/screens.json', JSON.stringify(frames));
  }
  function create(route) {
    const dom = new JSDOM(html, {
      runScripts: 'outside-only',
      pretendToBeVisual: true,
      url: 'http://localhost:3000' + route
    });
    const w = dom.window;
    pages.push(w);
    Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async value=>{w.copied=value;}}});
    w.TextEncoder = TextEncoder;
    w.TextDecoder = TextDecoder;
    w.HTMLElement.prototype.scrollIntoView = () => {};
    Object.defineProperty(w.HTMLElement.prototype, 'innerText', {
      get() {
        return this.textContent;
      }
    });
    w.HTMLCanvasElement.prototype.getContext = () => ({
      scale() {},
      clearRect() {},
      fillRect() {}
    });
    const a = {
        enabled: true,
        stop() {}
      },
      v = {
        getCapabilities:()=>({backgroundBlur:[true,false]}),
        applyConstraints:async c=>{w.blurEnabled=c.backgroundBlur.exact;},
        enabled: true,
        stop() {}
      };
    w.SpeechRecognition=class {
      start(){w.recognition=this;}
      abort(){w.recognition=null;}
    };
    w.Summarizer={create:async()=>({summarize:async text=>'Fixture '+text.length})};
    w.mediaRequests = 0;
    w.navigator.mediaDevices = {
      getUserMedia: async () => (w.mediaRequests++, {
        getTracks: () => [a, v],
        getAudioTracks: () => [a],
        getVideoTracks: () => [v]
      })
    };
    // Simulate browser-only capture and verify the download and persistence separately.
    w.confirm = () => true;
    w.navigator.mediaDevices.getDisplayMedia = w.navigator.mediaDevices.getUserMedia;
    w.URL.createObjectURL = blob => { w.downloadBytes = blob.size; return 'blob:test'; };
    w.HTMLAnchorElement.prototype.click = function () { w.downloadName = this.download; };
    w.MediaRecorder = class {
      start() { this.state = 'recording'; }
      stop() {
        this.state = 'inactive';
        this.ondataavailable({ data: new w.Blob(['fixture'], { type: 'video/webm' }) });
        this.onstop();
      }
    };
    w.RTCPeerConnection = class {
      addTrack() {}
      close() {}
      createOffer() {
        return Promise.resolve({});
      }
      createAnswer() {
        return Promise.resolve({});
      }
      setLocalDescription() {}
      setRemoteDescription() {}
    };
    w.HTMLFormElement.prototype.requestSubmit = function () {
      this.dispatchEvent(new w.Event('submit', {
        bubbles: true,
        cancelable: true
      }));
    };
    if (sid) for (let key of Object.keys(sid.localStorage)) w.localStorage.setItem(key, sid.localStorage.getItem(key));
    sid = w;
    w.eval(bundle);
  }
  async function js(expr) {
    return sid.eval(expr);
  }
  try {
    async function until(expr, n = 40) {
      for (let i = 0; i < n; i++) {
        if (await js(expr)) return true;
        await wait(250);
      }
      return false;
    }
    async function go(route) {
      let old = sid;
      create(route);
      old?.close();
      await wait(600);
      await until('document.body.innerText.length>10');
      console.log('UI', await js('document.body.innerText.slice(0,100)'));
    }
    async function fill(selector, value) {
      await js('(()=>{let el=document.querySelector(' + JSON.stringify(selector) + ');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,' + JSON.stringify(value) + ');el.dispatchEvent(new Event("input",{bubbles:true}))})()');
    }
    const click = label => js('[...document.querySelectorAll("button")].find(b=>[b.innerText.trim(),b.getAttribute("aria-label"),b.nextElementSibling?.tagName==="SPAN" && b.nextElementSibling.innerText].includes(' + JSON.stringify(label) + '))?.click()');
    await go('/files');
    check('signed out redirects', await js('location.pathname==="/login"'));
    capture('Sign in', 'Opening Files while signed out led to this login screen. The test then signed in with a disposable account.');
    await go('/register');
    check('registration form', await js('document.querySelectorAll("input").length>=4'));
    capture('Create an account', 'The test checked that the form renders. Registration and duplicate email handling were tested separately through the API.');
    await go('/login');
    await fill('input[type=email]', user.email);
    await fill('input[type=password]', user.password);
    await js('document.querySelector("form").requestSubmit()');
    check('DOM login', await until('location.pathname==="/dashboard"'));
    await until('document.querySelector("h1")?.textContent==="Dashboard"');
    capture('Dashboard', 'After sign-in the app loaded meeting and session history. The sidebar leads to the three main work areas.');
    await click('Manage organization');
    check('organization panel renders', await until('document.body.innerText.includes("Recent sign-ins")', 12));
      capture('Organization', 'An administrator can review member roles and recent activity. The API test changed a member role and checked the audit entry.');
    await go('/chat');
    check('conversation list renders',await until('document.body.innerText.includes("Planning")',16));
    await js('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("Second"))?.click()');
    check('private history renders',await until('document.body.innerText.includes("Thanks for sharing")',16));
    check('sender read receipt visible',await until('document.body.innerText.includes("Read by Second")',8));
    check('mention and attachment visible',await until('document.body.innerText.includes("@Second") && document.body.innerText.includes("Download qa.txt")',8));
    if (sid.document.querySelector('textarea')) {
      const box=sid.document.querySelector('textarea');
      Object.getOwnPropertyDescriptor(sid.HTMLTextAreaElement.prototype,'value').set.call(box,'Message from the team UI');
      box.dispatchEvent(new sid.Event('input',{bubbles:true}));
      await wait(150);
      await click('Send');
      check('team chat send through UI',await until('document.querySelector("article:last-child p")?.textContent.includes("Message from the team UI")',16));
      capture('Team chat','A private conversation with a mention, file attachment, read status and reply.');
    }
    for (const [route, label] of [['/files', 'Upload'], ['/remote/new', 'Share Your Screen'], ['/meeting/new', 'Meeting']]) {
      await go(route);
      check('UI ' + route, await js('document.body.innerText.includes(' + JSON.stringify(label) + ')'));
      if (route === '/files') capture('File manager', 'The test uploaded a text file, checked its size, previewed its contents and verified the downloaded bytes.');
      if (route === '/files') {
        await until('document.body.innerText.includes("qa.txt")');
        check('folder picker shows saved folder', await js('document.body.innerText.includes("Project notes")'));
        const searchBox='input[placeholder="Search files..."]';
        await fill(searchBox,'unrelated.pdf');
        check('file search hides nonmatches',await until('!document.querySelector("tbody")',10));
        await fill(searchBox,'QA.TXT');
        check('case insensitive file search finds match',await until('document.querySelector("tbody")?.textContent.includes("qa.txt")',10));
        await fill(searchBox,'');
        await click('Links and versions');
        check('version history UI',await until('document.body.innerText.includes("Restore version")',16));
        await click('Create link');
        check('generated download URL shown',await until('document.querySelector("input[readonly]")?.value.includes("/api/shared/")',16));
        await click('Close file settings');
        await click('Shared with me');
        check('shared folders UI',await until('document.body.innerText.includes("No folders have been shared")',16));
        await click('Preview');
        check('preview shows text', await until('document.querySelector("pre")?.textContent === "qa bytes"', 10));
      capture('Text preview', 'The file manager opened the uploaded test file without leaving the page.');
      }
      if (route === '/remote/new') {
        check('support dashboard visible', await js('document.body.innerText.includes("Support dashboard")'));
        await fill('input[placeholder="Computer name"]', 'Test laptop');
        await click('Save name');
        check('save computer via UI', await until('document.body.innerText.includes("Test laptop")', 12));
        await click('Favorite');
        check('favorite via UI', await until('document.body.innerText.includes("Unfavorite")', 12));
      capture('Computer list', 'The support dashboard stores private computer labels and shows recent sessions. It does not connect to a device.');
      }
      if (route === '/remote/new') capture('Remote control', 'The setup page rendered. The API created and ended a session record. Live remote control was not tested.');
      if (route === '/meeting/new') capture('Meeting setup', 'The left panel creates a room. The right panel accepts an existing code. The test used two accounts in the same room.');
    }
    sid.document.querySelector('input[type=checkbox]').click();
    await wait(180);
    await click('Schedule meeting');
    check('missing start time explained', await until('document.body.innerText.includes("Choose a future date")', 8));
    await fill('input[type=datetime-local]', '2037-08-17T14:30');
    await click('Schedule meeting');
    check('scheduled through UI', await until('document.body.innerText.includes("Add to calendar")', 12));
    await click('Copy Code');
    const copiedCode=sid.copied;
    await click('Copy Link');
    check('invite URL uses same meeting code',Boolean(copiedCode)&&sid.copied===sid.location.origin+'/meeting/'+copiedCode);
    await click('Add to calendar (.ics)');
    check('calendar download requested', sid.downloadBytes > 100 && sid.downloadName?.endsWith('.ics'));
      capture('Calendar invite', 'The scheduled meeting offers a calendar file with a ten-minute reminder.');
    await go('/meeting/' + m.meetingCode);
    const joined = await until('document.body.innerText.includes("Leave")');
    check('meeting opens', joined);
    if (joined) {
      const first = sid;
      sid = null;
      await go('/login');
      await fill('input[type=email]', second.email);
      await fill('input[type=password]', second.password);
      await js('document.querySelector("form").requestSubmit()');
      check('guest login', await until('location.pathname==="/dashboard"'));
      await go('/meeting/' + m.meetingCode);
      let guest = sid;
      check('waiting room before media capture', await until('document.body.innerText.includes("Waiting for the host")', 12) && guest.mediaRequests === 0);
      capture('Waiting room', 'Guests wait for admission before the browser requests camera or microphone access.');
      sid = first;
      check('host sees pending guest', await until('document.body.innerText.includes("Waiting room (1)")', 12));
      await click('Waiting room (1)');
      await until('document.body.innerText.includes("Decline")', 8);
      await click('Decline');
      sid = guest;
      check('decline ends request without capture', await until('document.body.innerText.includes("declined your request")', 16) && guest.mediaRequests === 0);
      await go('/meeting/' + m.meetingCode);
      guest = sid;
      sid = first;
      check('guest can request again', await until('document.body.innerText.includes("Admit")', 12));
      capture('Host admission', 'The host can admit or decline a waiting guest.');
      await click('Admit');
      await wait(400);
      await click('Close panel');
      sid = guest;
      check('guest joined', await until('document.body.innerText.includes("Leave")'));
      await wait(900);
      await click('People');
      check('guest sees two participants including host',await until('Array.from(document.querySelectorAll("h3")).some(h=>h.textContent==="Participants (2)" && h.parentElement.parentElement.textContent.includes("Test"))',12));
      await click('People');
      check('admitted user requests media once', guest.mediaRequests === 1);
      await click('Shared notes');
      await wait(200);
      function draft(value) {
        const el = sid.document.querySelector('textarea');
        Object.getOwnPropertyDescriptor(sid.HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new sid.Event('input', { bubbles: true }));
      }
      draft('Guest draft');
      sid = first;
      await click('Shared notes');
      await wait(200);
      draft('Meeting agenda');
      await wait(150);
      await click('Save notes');
      sid = guest;
      check('concurrent draft preserved', await until('document.body.innerText.includes("Notes changed")',12) && sid.document.querySelector('textarea').value === 'Guest draft');
      await click('Reload saved notes');
      check('guest can reload saved notes', await until('document.querySelector("textarea").value === "Meeting agenda"',8));
      capture('Shared notes', 'When the host saved notes the guest draft was preserved until the guest chose to reload.');
      await click('Close panel');
      sid = first;
      await click('Close panel');
      await wait(200);
      await click('Polls and quizzes');
      await wait(200);
      await fill('input[placeholder=Question]', 'Which day?');
      await fill('input[placeholder="Answer 1"]', 'Friday');
      await fill('input[placeholder="Answer 2"]', 'Saturday');
      const select = sid.document.querySelector('select');
      select.value = '0';
      select.dispatchEvent(new sid.Event('change', { bubbles: true }));
      await wait(150);
      await click('Start voting');
      sid = guest;
      check('quiz announced', await until('document.body.innerText.includes("Vote now")', 12));
      await click('Vote now');
      await wait(300);
      check('answer hidden before close', !sid.document.body.textContent.includes(' - Correct'));
      await click('Friday');
      check('guest vote confirmed', await until('document.body.innerText.includes("Your vote")', 12));
      check('second vote disabled', Array.from(sid.document.querySelectorAll('button')).some(b => b.textContent === 'Saturday' && b.disabled));
      sid = first;
      await click('Close voting');
      sid = guest;
      check('quiz result delivered', await until('document.body.innerText.includes("Friday (1) - Your vote - Correct")', 12));
      capture('Quiz results', 'The correct answer and totals appeared after the host closed voting.');
      await click('Close panel');
      sid = first;
      await click('Close panel');
      sid = guest;
      await click('Chat');
      sid = first;
      await wait(900);
      await click('Raise hand');
      sid = guest;
      check('guest sees raised hand', await until('document.body.innerText.includes("raised a hand")', 8));
      capture('Raised hand', 'The guest received a live notice when the host raised a hand.');
      sid = first;
      await click('Lower hand');
      sid = guest;
      check('guest sees lowered hand', await until('document.body.innerText.includes("lowered a hand")', 8));
      sid = first;
      sid.document.querySelector('button[aria-label="Applaud"]').click();
      sid = guest;
      check('guest receives applause', await until('document.querySelector("[role=status]")?.textContent.includes("\u{1F44F}")', 8));
      sid = first;
      await click('Mute');
      await wait(250);
      check('mute disables audio', await js('document.querySelector("video").srcObject.getAudioTracks()[0].enabled===false'));
      await click('Unmute');
      await wait(250);
      check('unmute restores audio', await js('document.querySelector("video").srcObject.getAudioTracks()[0].enabled'));
      await click('Blur background');
      await wait(180);
      check('device blur requested',sid.blurEnabled===true);
      await click('Original camera');
      await wait(180);
      check('device blur disabled',sid.blurEnabled===false);
      await click('Stop Video');
      await wait(350);
      check('camera toggle off', await js('document.body.innerText.includes("Start Video")'));
      capture('Camera off', 'The host stopped local video. Look for Start Video on the bottom bar. The preview uses simulated media.');
      await click('Start Video');
      await wait(250);
      check('camera toggle on', await js('document.body.innerText.includes("Stop Video")'));
      await click('Chat');
      await wait(350);
      check('chat panel', await js('!!document.querySelector("input,textarea")'));
      await fill('input[placeholder="Type a message..."]', 'hello qa');
      await js('document.querySelector("form input")?.form.requestSubmit()');
      check('chat message echoed', await until('document.body.innerText.includes("hello qa")', 15));
      sid = guest;
      check('guest received message', await until('document.body.innerText.includes("hello qa")', 15));
      capture('Guest chat', 'The host sent "hello qa" through the real Socket.IO server. This is the guest view after delivery. Video tiles have no recorded pixels.');
      sid = first;
      await fill('input[type=search]', 'unmatched');
      check('chat search filters', await until('document.body.innerText.includes("No matching messages")', 8));
      await fill('input[type=search]', '');
      await click('Edit message');
      await wait(150);
      await fill('input[placeholder="Type a message..."]', 'edited hello');
      sid.document.querySelector('form input').form.requestSubmit();
      sid = guest;
      check('guest receives message edit', await until('document.body.innerText.includes("edited hello")', 10));
      await go('/meeting/' + m.meetingCode);
      await until('document.body.innerText.includes("Leave")');
      await click('Chat');
      guest = sid;
      check('history after reload', await until('document.body.innerText.includes("edited hello")', 12));
      capture('Saved chat', 'The guest rejoined and saw the edited message from the saved meeting history.');
      sid = first;
      await click('Captions and transcript');
      await wait(180);
      await click('Share my captions');
      await wait(180);
      if(first.recognition)first.recognition.onresult({resultIndex:0,results:[{isFinal:true,0:{transcript:'Discuss timeline'}}]});
      sid=guest;
      await click('Captions and transcript');
      check('guest receives simulated caption',await until('document.body.innerText.includes("Discuss timeline")',12));
      await click('Download transcript');
      check('transcript export requested',guest.downloadName==='transcript.txt'&&guest.downloadBytes>10);
      await click('AI summary');
      check('simulated summary rendered',await until('document.body.innerText.includes("Fixture")',8));
      await click('Close captions');
      sid=first;
      await click('Stop sharing my captions');
      await wait(150);
      check('caption capture stopped',first.recognition===null);
      await click('Close captions');
      await js('Array.from(document.querySelectorAll("label")).find(l=>l.textContent.includes("Save recording to my account"))?.querySelector("input")?.click()');
      await wait(200);
      await click('Record');
      await wait(500);
      const [records] = await db.execute('SELECT status FROM recordings WHERE meeting_id=?', [m.meetingId]);
      check('record button creates recording entry', records.length > 0, await js('document.body.innerText.includes("Stop Rec")'));
      sid = guest;
      check('guest sees recording notice', await until('document.body.innerText.includes("Host is recording")', 8));
      capture('Recording notice', 'The guest saw the red recording notice. The test checked the download request with simulated bytes, without recording real media.');
      sid = first;
      await click('Stop Rec');
      await wait(600);
      check('recording saved to server through UI',await until('document.body.innerText.includes("Saved to your recording library")',20));
      check('recording download requested', sid.downloadBytes === 7 && sid.downloadName?.endsWith('.webm'));
      const [[output]] = await db.execute('SELECT status, file_size FROM recordings WHERE meeting_id=?', [m.meetingId]);
      check('recording finalized', output?.status === 'completed' && output.file_size === 7);
      sid = guest;
      await click('Leave');
      await wait(500);
      sid = first;
      await click('Whiteboard');
      await wait(350);
      check('whiteboard canvas', await js('!!document.querySelector("canvas")'));
      capture('Whiteboard', 'The host opened the canvas. This check covers the toolbar and canvas being present, not drawing synchronization.');
      await click('Leave');
      await wait(1200);
      check('leave returns dashboard', await js('location.pathname==="/dashboard"'));
      await click('Recording library');
      check('playback library entry renders',await until('document.body.innerText.includes("Play recording")',12));
      await click('Play recording');
      check('playback control loads fixture',await until('document.querySelector("video[controls]")?.src.includes("blob:test")',12));
      let [rows] = await db.execute('SELECT status FROM meeting_participants WHERE meeting_id=?', [m.meetingId]);
      check('leave updates database', rows.length === 2 && rows.every(r => r.status === 'left'), rows.map(r => r.status));
    }
    await go('/meeting/join');
    await fill('input[placeholder^="Enter meeting code"]', p.meetingCode);
    await js('document.querySelector(\'input[placeholder^="Enter meeting code"]\').form.requestSubmit()');
    await wait(2600);
    check('protected room prompts for password', await js('!!document.querySelector(\'input[placeholder="Meeting password"]\')'), await js('location.pathname'));
    check('meeting password prompt preserves login', await js('JSON.parse(localStorage.getItem("remoteconnect-auth")).state.isAuthenticated'));
    const prompt = 'input[placeholder="Meeting password"]';
    await fill(prompt, 'incorrect');
    sid.document.querySelector(prompt).form.requestSubmit();
    check('incorrect password allows retry', await until('document.body.innerText.includes("Incorrect meeting password")', 12));
    capture('Password retry', 'An incorrect room password showed an error here. The user stayed signed in and then joined with the correct password.');
    await fill(prompt, 'Test-Only');
    sid.document.querySelector(prompt).form.requestSubmit();
    check('protected meeting opens after retry', await until('document.body.innerText.includes("Leave")'));
    await click('Leave');
    await wait(1000);
    check('dashboard after protected meeting', await js('location.pathname==="/dashboard"'));
    capture('Back to dashboard', 'The user left the protected room and returned here. In the two-user test, both participant records were marked left in MySQL.');
  } finally {
    for (const w of pages) w.close();
  }
}
