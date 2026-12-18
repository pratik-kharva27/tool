const router = require('express').Router();
const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const {query,transaction} = require('../config/database');
const {authenticate} = require('../middleware/auth');
const run=fn=>(req,res,next)=>fn(req,res).catch(next);
const digest=(id,purpose,code)=>crypto.createHmac('sha256',process.env.JWT_SECRET)
  .update(['mail',id,purpose,code].join('|')).digest('hex');

router.get('/status',authenticate,run(async(req,res)=>{
  const [state]=await query('SELECT verified_at FROM account_state WHERE user_id=?',[req.user.id]);
  res.json({verified:Boolean(state?.verified_at)});
}));

router.post('/:purpose/:step', (req,res,next)=>{
  if(req.params.purpose==='verify') return authenticate(req,res,next);
  if(req.params.purpose==='reset') return next();
  res.sendStatus(404);
},run(async(req,res)=>{
  const {purpose,step}=req.params;
  const {email,code,password}=req.body;
  const verify=purpose==='verify';
  if(!verify && typeof email!=='string')return res.sendStatus(400);
  const [user]=await query('SELECT id,email FROM users WHERE '+(verify?'id':'email')+'=?',[verify?req.user.id:email.trim()]);
  if(step==='request'){
    const relay=process.env.MAIL_RELAY_URL;
    const key=process.env.MAIL_RELAY_KEY;
    if(!relay || !key || !(relay.startsWith('https://') || (process.env.NODE_ENV==='test' && relay==='http://127.0.0.1:3000/test-mail')))
      return res.status(503).json({error:'Email delivery is not configured. Contact your administrator.'});
    if(user){
      const value=crypto.randomInt(10000000,100000000).toString();
      const hash=digest(user.id,purpose,value);
      await query(`INSERT INTO mail_actions(user_id,purpose,digest,expires) VALUES (?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE))
        ON DUPLICATE KEY UPDATE digest=?,expires=DATE_ADD(UTC_TIMESTAMP(),INTERVAL 15 MINUTE),attempts=0`,[user.id,purpose,hash,hash]);
      try{
        const response=await fetch(relay,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
          headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
          body:JSON.stringify({to:user.email,subject:verify?'Verify your email':'Reset your password',
            text:'Your RemoteConnect code is '+value+'. It expires in 15 minutes. Ignore this if you did not request it.'})});
        if(!response.ok)throw Error('Delivery failed');
      }catch{
        await query('DELETE FROM mail_actions WHERE user_id=? AND purpose=? AND digest=?',[user.id,purpose,hash]);
        console.warn('Mail relay delivery failed');
        if(verify)return res.status(503).json({error:'Email delivery failed. Try later.'});
      }
    }
    return res.sendStatus(202);
  }
  if(step!=='confirm')return res.sendStatus(404);
  const invalid=()=>res.status(400).json({error:'Invalid or expired code. Request a new code.'});
  if(!user || typeof code!=='string' || !/^[0-9]{8}$/.test(code))return invalid();
  if(!verify && (typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72))
    return res.status(400).json({error:'Use at least 8 characters and at most 72 bytes.'});
  const ok=await transaction(async db=>{
    const [[record]]=await db.execute(`SELECT digest FROM mail_actions WHERE user_id=? AND purpose=?
      AND attempts<5 AND expires>UTC_TIMESTAMP() FOR UPDATE`,[user.id,purpose]);
    if(!record)return false;
    if(!crypto.timingSafeEqual(Buffer.from(record.digest),Buffer.from(digest(user.id,purpose,code)))){
      await db.execute('UPDATE mail_actions SET attempts=attempts+1 WHERE user_id=? AND purpose=?',[user.id,purpose]);
      return false;
    }
    if(verify){
      await db.execute('INSERT INTO account_state(user_id,verified_at) VALUES (?,NOW()) ON DUPLICATE KEY UPDATE verified_at=NOW()',[user.id]);
    }else{
      await db.execute('UPDATE users SET password_hash=? WHERE id=?',[await bcrypt.hash(password,12),user.id]);
      await db.execute('INSERT INTO account_state(user_id,generation) VALUES (?,1) ON DUPLICATE KEY UPDATE generation=generation+1',[user.id]);
    }
    await db.execute('DELETE FROM mail_actions WHERE user_id=? AND purpose=?',[user.id,purpose]);
    return true;
  });
  if(!ok)return invalid();
  if(!verify)req.app.get('io').in('user:'+user.id).disconnectSockets(true);
  res.sendStatus(204);
}));
module.exports=router;
