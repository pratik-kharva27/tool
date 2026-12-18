const test=require('node:test'),assert=require('node:assert/strict');
const req=require('module').createRequire(require('path').resolve('frontend/package.json'));
const {window}=new (req('jsdom').JSDOM)('<main></main>');
global.IS_REACT_ACT_ENVIRONMENT=true;global.window=window;global.document=window.document;
const React=req('react'),dom=req('react-dom');
function component(name){
 const code=req('@babel/core').transformFileSync('frontend/src/components/Remote/'+name+'.jsx',{babelrc:false,configFile:false,presets:[req.resolve('@babel/preset-env'),req.resolve('@babel/preset-react')]}).code;
 const exp={};new Function('require','exports',code)(req,exp);
 return exp.default;
}
const Toolbar=component('Toolbar'),Canvas=component('RemoteCanvas');
const root=req('react-dom/client').createRoot(document.querySelector('main'));
let events=[],quality=[];
const videoRef=React.createRef();
function render(status='connected'){
 React.act(()=>root.render(React.createElement('div',null,
  React.createElement(Toolbar,{sessionId:'test',stats:{},connectionStatus:status,quality:'adaptive',onQualityChange:q=>quality.push(q)}),
  React.createElement(Canvas,{videoRef,isConnected:true,onInput:e=>events.push(e)}))));
}
const button=name=>document.querySelector('[title="'+name+'"]');
function click(el){React.act(()=>{el.focus();el.click()})}
function key(el,key){
 const event=new window.KeyboardEvent('keydown',{bubbles:true,cancelable:true,key});
 React.act(()=>{el.dispatchEvent(event)});
 return event.defaultPrevented;
}
render();
for(const name of ['Monitors','Clipboard','Files']){
 test(name+' describes unavailable operation without sending a command',()=>{
  const b=button(name);
  assert.match(b.textContent,/Unavailable/);
  click(b);
  assert.match(document.querySelector('[role=status]').textContent,/unavailable/);
  assert.equal(b.getAttribute('aria-expanded'),'true');
  key(b,'Escape');
  assert.equal(b.getAttribute('aria-expanded'),'false');
  assert.equal(document.activeElement,b);
  assert.equal(events.length+quality.length,0);
 });
}
test('quality picker closes and returns focus after selection',()=>{
 const b=button('Quality');click(b);
 assert.equal(key(b,'Tab'),false);
 const panel=document.getElementById(b.getAttribute('aria-controls'));
 assert.match(panel.textContent,/does not confirm/);
 click(panel.querySelectorAll('button')[2]);
 assert.deepEqual(quality,['medium']);
 assert.equal(document.activeElement,b);
 assert.equal(events.length,0);
});
test('canvas keyboard handling stays inside focused canvas and allows tab',()=>{
 const canvas=videoRef.current.parentNode;
 React.act(()=>canvas.focus());assert.equal(key(canvas,'Tab'),false);
 assert.equal(key(canvas,'a'),true);
 assert.equal(events.length,1);
});
test('connection loss clears picker and blocks changes',()=>{
 click(button('Quality'));render('error');
 assert.equal(button('Quality').disabled,true);
 assert.equal(button('Quality').getAttribute('aria-expanded'),'false');
 assert.equal(button('Fullscreen').disabled,true);
});
test('fullscreen denial is visible and restores the control',async()=>{
 document.fullscreenEnabled=true;
 document.exitFullscreen=async()=>{};
 document.documentElement.requestFullscreen=async()=>{throw Error('denied')};
 render();
 const control=button('Fullscreen');
 await React.act(async()=>{control.click()});
 assert.match(document.querySelector('[role=alert]').textContent,/permissions/);
 assert.equal(control.disabled,false);
});
test.after(()=>{React.act(()=>root.unmount());window.close()});


