const {test}=require('node:test');
const assert=require('node:assert/strict');
const express=require('../backend/node_modules/express');
const {failedAuthenticationBudget,accountBudget}=require('../backend/src/middleware/apiBudget');
const {requirePermission}=require('../backend/src/middleware/rbac');

test('one account exhausts its normal budget while another retains its own',async t=>{
  const app=express();
  // Local middleware fixture only. Application authentication runs in the integration suite.
  let current='first';
  app.get('/fixture',failedAuthenticationBudget,(req,res,next)=>{
    req.user={id:current};
    next();
  },accountBudget,(req,res)=>res.sendStatus(204));
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await new Promise(resolve=>server.once('listening',resolve));
  const read=()=>fetch('http://127.0.0.1:'+server.address().port+'/fixture');
  for(let i=1;i<=100;i++){
    const r=await read();
    assert.equal(r.status,204);
    assert.equal(+r.headers.get('ratelimit-remaining'),100-i);
  }
  const limited=await read();
  assert.equal(limited.status,429);
  const delay=Number(limited.headers.get('retry-after'));
  assert.ok(delay>0 && delay<=900);
  assert.equal((await limited.json()).retryAfter,delay);
  current='second';
  const separate=await read();
  assert.equal(separate.status,204);
  assert.equal(separate.headers.get('ratelimit-remaining'),'99');
});

for (const [role,action] of [['viewer','meeting:join'],['member','session:create'],['manager','meeting:manage'],['org_admin','org:manage_users']]){
  test(role+' expected permission '+action,()=>{
    let called=0;
    requirePermission(action)({user:{role}}, {},()=>called++);
    assert.equal(called,1);
  });
}
