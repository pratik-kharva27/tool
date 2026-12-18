const fs = require('node:fs');
process.chdir(__dirname);
const screens = require('./build/screens.json');
const results = require('./results.json');
const css = fs.readFileSync('build'+require('./build/asset-manifest.json').files['main.css'],'utf8').split('/*# sourceMappingURL')[0];
if(screens.length!==23 || !results.some(r=>r.name==="POST auth/logout") || results.some(r=>!r.ok)) throw Error('Incomplete test run');
const pack = x => JSON.stringify(x).replaceAll('<','\\u003c');
fs.writeFileSync('UI-walkthrough.html', `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RemoteConnect | Test walkthrough</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eff3f8;color:#152741;font:15px/1.45 "Segoe UI",sans-serif}
header,section,footer,nav{display:flex;align-items:center;gap:10px}header{background:white;border-bottom:1px solid #d7dfeb;padding:13px 3%}header strong{font-size:18px;letter-spacing:-.5px}small{color:#61718a}button,select{font:inherit;color:inherit;background:white;border:1px solid #c9d4e4;border-radius:8px;padding:8px 14px;cursor:pointer}button:hover{background:#e2ecfa}button:disabled{opacity:.42;cursor:default}
#tests{margin-left:auto;color:#09664e;background:#e0f6ed;border-color:#b9e8d5;font-weight:600}
main{margin:auto;width:94%;max-width:1600px}section{justify-content:space-between;margin:14px 0;flex-wrap:wrap}h1{font-size:23px;letter-spacing:-.5px;margin:0}#step{font-size:12px;color:#355da1;font-weight:700;letter-spacing:1.3px}
#next{background:#2458bd;color:white;border-color:#2458bd}#viewport{margin:auto;position:relative;overflow:hidden;border-radius:10px;background:#0f172a;box-shadow:0 5px 16px #172c481a}
iframe{border:0;width:1366px;height:820px;transform-origin:0 0;display:block}footer{margin:14px auto 12px;align-items:flex-start;max-width:950px}footer b{color:#2259ac;white-space:nowrap}p{margin:0}#track{display:flex;gap:5px;margin:10px auto;justify-content:center}#track button{padding:4px;width:32px;font-size:13px}#track .active{color:white;background:#2458bd}dialog{border:none;width:min(700px,94%);border-radius:15px;color:#172a43;padding:22px}dialog::backdrop{background:#071630ad}li{overflow-wrap:anywhere;padding:6px;border-bottom:1px solid #eee}li::marker{color:#12835b}#close{float:right}
@media(max-width:740px){header small{display:none}header strong{font-size:15px}button,select{font-size:13px;padding:8px}nav{flex-wrap:wrap}#track{flex-wrap:wrap}footer{display:block}}
</style>
<header><strong>RemoteConnect</strong><small>Local test walkthrough &nbsp; / &nbsp; Static UI snapshots</small><button id="tests">${results.length} checks passed</button></header>
<main><section><div><div id="step"></div><h1></h1></div>
<nav><select aria-label="Jump to screen"></select><button id="zoom">Actual size</button><button id="prev">Back</button><button id="next">Next</button></nav></section>
<div id="viewport"><iframe title="App screen from the test" sandbox=""></iframe></div>
<div id="track"></div>
<footer><b>Test notes</b><p id="note"></p></footer>
<center><small>Use the arrow keys or choose a step. App controls are inactive. Camera, microphone and recording were simulated.</small></center></main>
<dialog><button id="close">Close</button><h2>${results.length} passed &middot; 0 failed</h2><p>Local MySQL, HTTP and Socket.IO with the compiled React UI in jsdom. These results do not verify live devices or production deployment.</p><ol></ol></dialog>
<script>
const frames=${pack(screens)},results=${pack(results)},css=${pack(css)};
const $=s=>document.querySelector(s);
let i=0,full=false;
function fit(){
 const box=$('#viewport');
 const ratio=Math.min(1,$('main').clientWidth/1366,Math.max(340,innerHeight-268)/820);
 box.style.width=full?'100%':1366*ratio+'px';
 box.style.height=full?'75vh':820*ratio+'px';
 box.style.overflow=full?'auto':'hidden';
 $('iframe').style.transform='scale('+(full?1:ratio)+')';
}
function show(n){
 i=Math.max(0,Math.min(frames.length-1,n));
 const f=frames[i];
 $('select').selectedIndex=i;
 $('#step').textContent='STEP '+String(i+1).padStart(2,'0')+' / '+frames.length;
 $('h1').textContent=f.title;
 $('#note').textContent=f.note;
 $('#prev').disabled=i===0;
 $('#next').textContent=i===frames.length-1?'Restart':'Next';
 [...$('#track').children].forEach((b,j)=>b.className=j===i?'active':'');
 $('iframe').srcdoc='<!doctype html><meta charset="utf-8"><style>'+css+' button,input,a,select,textarea{pointer-events:none}</style>'+f.markup;
 $('#viewport').scrollTop=0;$('#viewport').scrollLeft=0;fit();
}
frames.forEach((f,j)=>{
 $('select').add(new Option((j+1)+'. '+f.title,j));
 const b=document.createElement('button');b.textContent=j+1;b.title=f.title;b.onclick=()=>show(j);$('#track').append(b);
});
results.forEach(r=>{const li=document.createElement('li');li.textContent=r.name;$('ol').append(li)});
$('#tests').onclick=()=>$('dialog').showModal();$('#close').onclick=()=>$('dialog').close();
$('select').onchange=e=>show(+e.target.value);
$('#next').onclick=()=>show((i+1)%frames.length);$('#prev').onclick=()=>show(i-1);
$('#zoom').onclick=()=>{full=!full;$('#zoom').textContent=full?'Fit screen':'Actual size';fit()};
onresize=fit;onkeydown=e=>{if($('dialog').open||e.target.tagName==='SELECT')return;if(e.key==='ArrowRight')show(i+1);if(e.key==='ArrowLeft')show(i-1)};
show(0);
</script></html>`);
