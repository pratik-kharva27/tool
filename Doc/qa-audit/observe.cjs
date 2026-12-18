// Preload only for the isolated API process. Never persist request URLs or payloads.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const inventory=require('./routes.json').map(([method,pattern])=>({
  method,pattern,match:new RegExp('^'+pattern.replace(/:\w+/g,'[^/]+')+'/?$')
})).sort((a,b)=>(a.pattern.match(/:/g)||[]).length-(b.pattern.match(/:/g)||[]).length);
const listen=http.Server.prototype.listen;
const out=path.join(__dirname,'metrics.ndjson');
const start=performance.now();
const cpu=process.cpuUsage();
http.Server.prototype.listen=function(port,...args){
  if(Number(port)!==3001 || process.env.NODE_ENV!=='test')throw Error('Unexpected listener');
  this.prependListener('request',(req,res)=>{
    const pathname=req.url.split('?')[0];
    const route=inventory.find(r=>r.method===req.method&&r.match.test(pathname));
    const t=performance.now();
    res.once('finish',()=>{
      const usage=process.cpuUsage(cpu);
      const record={method:req.method,route:route?.pattern||'other',status:res.statusCode,
        ms:+(performance.now()-t).toFixed(2),elapsed:Math.round(performance.now()-start),
        rss:process.memoryUsage.rss(),cpuMs:Math.round((usage.user+usage.system)/1000)};
      fs.appendFileSync(out,JSON.stringify(record)+'\n');
    });
  });
  return listen.call(this,port,'127.0.0.1',...args);
};
// Second run only. Change the shared API quota for this disposable test process.
if(process.env.QA_EXTENDED==='1' && process.env.NODE_ENV==='test'){
 const mod=require('node:module'),js=mod._extensions['.js'];
 mod._extensions['.js']=function(m,file){
 if(file!==path.resolve(__dirname,'../backend/src/server.js'))return js(m,file);
 const src=fs.readFileSync(file,'utf8');
 if(!src.includes('max: 100,'))throw Error('Review test quota');
 m._compile(src.replace('max: 100,','max: 300,'),file);
 };
}
