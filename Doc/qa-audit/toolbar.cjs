const test=require('node:test'),assert=require('node:assert/strict');
const req=require('module').createRequire(require('path').resolve('frontend/package.json'));
const {window}=new (req('jsdom').JSDOM)('<main></main>');
global.window=window;global.document=window.document;
const React=req('react'),dom=req('react-dom');
const code=req('@babel/core').transformFileSync('frontend/src/components/Remote/Toolbar.jsx',{babelrc:false,configFile:false,presets:[req.resolve('@babel/preset-env'),req.resolve('@babel/preset-react')]}).code;
const exp={};new Function('require','exports',code)(req,exp);
const root=req('react-dom/client').createRoot(document.querySelector('main'));
let calls=[];
dom.flushSync(()=>root.render(React.createElement(exp.default,{stats:{},sessionId:'fixture',connectionStatus:'connected',quality:'adaptive',onDisconnect:()=>calls.push('disconnect'),onQualityChange:q=>calls.push(q)})));
function click(button){assert.ok(button);dom.flushSync(()=>button.click())}
for(const name of ['Monitors','Clipboard','Files','Quality']){
 test(name+' click has a visible DOM response or callback',()=>{
 const before=document.body.innerHTML;calls=[];
 click(document.querySelector('[title="'+name+'"]'));
 assert.ok(document.body.innerHTML!==before||calls.length,'No response');
 });
}
for(const [name,value] of [['High','high'],['Disconnect','disconnect']]){
 test(name+' callback',()=>{calls=[];click([...document.querySelectorAll('button')].find(b=>b.textContent.trim()===name));assert.deepEqual(calls,[value])});
}
test.after(()=>{root.unmount();window.close()});
