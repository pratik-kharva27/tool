// Run from the repository root after creating an isolated MySQL datadir.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net');
const root=__dirname;
const original=path.resolve(root,'../qa-output');
async function ready(port){
  await new Promise((resolve,reject)=>{
    const socket=net.createServer();
    socket.once('error',reject);
    socket.listen(port,'127.0.0.1',()=>socket.close(resolve));
  });
}
async function run(){
  for(const p of [3000,3001,33877,33999])await ready(p);
  if(!fs.existsSync(path.join(root,'db/auto.cnf'))||fs.existsSync(path.join(root,'metrics.ndjson')))throw Error('Use a fresh audit directory');
  fs.cpSync(path.join(root,'compiled'),path.join(root,'build'),{recursive:true,filter:p=>!p.endsWith('screens.json')});
  fs.copyFileSync(path.join(original,'resume.cjs'),path.join(root,'resume.cjs'));
  let code=fs.readFileSync(path.join(original,'dom.cjs'),'utf8');
  function replace(from,to){
    if(code.split(from).length!==2)throw Error('Harness changed, review instrumentation');
    code=code.replace(from,()=>to);
  }
  replace("['../backend/src/server.js']","['--require', path.resolve('observe.cjs'), '../backend/src/server.js']");
  replace('      ...process.env,', "      SystemRoot:process.env.SystemRoot, PATH:process.env.PATH,TEMP:process.env.TEMP,TMP:process.env.TMP,NODE_ENV:'test',REDIS_HOST:'127.0.0.1',");
  replace("  const item = await call('sessions/book'",`  const burstStart=performance.now();
  const batches=await Promise.all([1,2,3].map(()=>call('files')));
  check('three concurrent empty library reads',batches.every(x=>x.files?.length===0));
  fs.writeFileSync('burst.json',JSON.stringify({reads:3,ms:Math.round(performance.now()-burstStart)}));
  const item = await call('sessions/book'`);
  replace("        await click('Links and versions');",`        const zone=Array.from(sid.document.querySelectorAll('p')).find(p=>p.textContent.includes('Drag & drop files'))?.parentElement;
        if(zone){
          const drop=new sid.Event('drop',{bubbles:true,cancelable:true});
          Object.defineProperty(drop,'dataTransfer',{value:{files:[new sid.File(['drop fixture'],'drop-test.txt',{type:'text/plain'})]}});
          zone.dispatchEvent(drop);
          check('simulated file drop lists uploaded file',await until('document.body.innerText.includes("drop-test.txt")',24));
        }else check('simulated file drop lists uploaded file',false);
        await click('Links and versions');`.replace("await click('Links and versions');","await js('Array.from(document.querySelectorAll(\"tr\")).find(r=>r.textContent.includes(\"qa.txt\"))?.querySelector(\"button\")?.click()');"));
  replace("        await click('Preview');", "        await js('Array.from(document.querySelectorAll(\"tr\")).find(r=>r.textContent.includes(\"qa.txt\"))?.querySelectorAll(\"button\")[1]?.click()');");
  replace("  const [[tools]] =",`  const added=(await call('files')).files?.find(f=>f.original_name==='drop-test.txt');
  if(added){
    check('drop persisted exact contents',(await call('files/'+added.id+'/download'))==='drop fixture');
    await call('files/'+added.id,undefined,200,'DELETE');
    await call('files/'+added.id+'?permanent=true',undefined,200,'DELETE');
  }
  const [[tools]] =`);
  replace("  const report = await call('meetings/'", `  for (let round = 1; round <= 2; round++) {
    const start = performance.now();
    const responses = await Promise.all([auth, guestAccount].flatMap(account =>
      ['sessions', 'meetings', 'meetings?upcoming=true'].map(async route => {
        const r = await fetch(base + '/api/' + route, {headers:{Authorization:'Bearer ' + account.accessToken}});
        const body = await r.json();
        return r.status === 200 && Array.isArray(body[route.startsWith('sessions')?'sessions':'meetings']);
      })
    ));
    check('two simultaneous dashboard refreshes round ' + round, responses.every(Boolean));
    fs.appendFileSync('dashboard.ndjson',JSON.stringify({round,ms: Math.round(performance.now()-start)})+'\\n');
  }
  const report = await call('meetings/'`);
  const entry=path.join(root,'run.cjs');
  fs.writeFileSync(entry,code);
  require(entry);
}
run().catch(e=>{console.error(e.code||'Fixture preparation failed');process.exitCode=1;});

