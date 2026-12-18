import React, {useState} from 'react';
import api from '../config/api';

export default function EmailAction({verify=false}) {
  const [open,show]=useState(false);
  const [email,setEmail]=useState('');
  const [code,setCode]=useState('');
  const [password,setPassword]=useState('');
  const [busy,wait]=useState(false);
  const [message,say]=useState('');
  const [verified,setVerified]=useState(false);
  const path='/account/'+(verify?'verify':'reset');
  const field='block w-full rounded bg-dark-700 text-white p-2';
  async function run(action){
    say('');wait(true);
    try{
      if(action==='status'){
        const {data}=await api.get('/account/status');
        setVerified(data.verified);
        show(!data.verified);
      }else if(action==='request'){
        await api.post(path+'/request',{email});
        say('If the account is eligible, check your inbox for an eight-digit code. It expires in 15 minutes.');
      }else{
        await api.post(path+'/confirm',{email,code,password});
        setVerified(verify);show(false);setCode('');setPassword('');
        say(verify?'Email verified.':'Password changed. Sign in with your new password.');
      }
    }catch(e){say(e.response?.data?.error || 'Could not complete your request. Please try again.');}
    finally{wait(false);}
  }
  return <section className="text-sm my-3 space-y-2">
    {verified?<p>Email verified</p>:<button type="button" className="text-primary-400" disabled={busy}
      onClick={()=>verify&&!open?run('status'):show(!open)}>{open?'Close':verify?'Verify my email':'Forgot password?'}</button>}
    {open && <form className="space-y-2 max-w-md" onSubmit={e=>{e.preventDefault();run('confirm');}}>
      {!verify && <input type="email" className={field} required placeholder="Account email" value={email} onChange={e=>setEmail(e.target.value)}/>}
      <button type="button" className="underline" disabled={busy||(!verify&&!email)} onClick={()=>run('request')}>Email me a code</button>
      <input className={field} placeholder="Eight-digit code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{8}" value={code} onChange={e=>setCode(e.target.value)} required/>
      {!verify && <input type="password" autoComplete="new-password" className={field} placeholder="New password (8 or more characters)" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/>}
      <button disabled={busy} className="rounded p-2 bg-primary-600 text-white">{verify?'Confirm email':'Reset password'}</button>
    </form>}
    {message && <p role="status">{message}</p>}
  </section>;
}
