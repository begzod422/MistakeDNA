'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Loader2,MailCheck} from 'lucide-react';
import AuthShell from './AuthShell';
import CodeInput from './CodeInput';
import {api} from '../lib/api';
import useLocale from '../lib/useLocale';
import {codeCopy,codeErrorText} from '../lib/auth-copy';
import {redirectAfterAuth,joinFromUrl} from '../lib/auth-redirect';

const COOLDOWN=60;
export default function VerifyEmailForm(){
 const router=useRouter();
 const [locale,setLocale]=useLocale();
 const c=codeCopy(locale);
 const [email,setEmail]=useState('');
 const [code,setCode]=useState('');
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [cooldown,setCooldown]=useState(COOLDOWN);
 const [focusKey,setFocusKey]=useState(0);
 const [join,setJoin]=useState('');

 useEffect(()=>{
  const q=new URLSearchParams(window.location.search);
  const e=(q.get('email')||'').trim();
  if(!e){router.replace('/register');return}
  setEmail(e);setJoin(joinFromUrl());
  if(q.get('mailFailed')==='1')setNotice(c.mailFailed);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[router]);
 useEffect(()=>{if(cooldown<=0)return;const id=setTimeout(()=>setCooldown(x=>x-1),1000);return ()=>clearTimeout(id)},[cooldown]);

 async function verify(value){
  if(loading||value.length!==6)return;
  setLoading(true);setError('');setNotice('');
  try{
   const result=await api('/auth/verify-email',{method:'POST',body:{email,code:value}});
   redirectAfterAuth(router,result.user);
  }catch(err){
   setError(codeErrorText(err.message,locale));setCode('');setFocusKey(k=>k+1);setLoading(false);
  }
 }
 async function resend(){
  if(cooldown>0)return;
  setError('');setNotice('');
  try{await api('/auth/resend-code',{method:'POST',body:{email}});setNotice(c.resent);setCooldown(COOLDOWN);setCode('');setFocusKey(k=>k+1)}
  catch(err){setError(codeErrorText(err.message,locale))}
 }
 const joinQuery=join?'?join='+encodeURIComponent(join):'';
 return <AuthShell locale={locale} setLocale={setLocale} kicker={c.verifyKicker} title={c.verifyTitle} desc={email?c.verifyDesc(email):''}>
  <form className="auth-form" onSubmit={e=>{e.preventDefault();verify(code)}}>
   <div className="code-field"><span className="code-icon"><MailCheck size={18}/></span><span>{c.codeLabel}</span></div>
   <CodeInput value={code} onChange={v=>{setCode(v);setError('')}} onComplete={verify} disabled={loading} invalid={!!error} label={c.codeLabel} focusKey={focusKey}/>
   {error&&<div className="error-message" role="alert">{error}</div>}
   {notice&&<div className="auth-notice" role="status">{notice}</div>}
   <button type="submit" disabled={loading||code.length!==6} className="button button-primary button-wide">{loading?<><Loader2 size={18} className="spin"/>{c.checking}</>:c.verifyBtn}</button>
  </form>
  <div className="code-actions">
   <button type="button" className="link-button" onClick={resend} disabled={cooldown>0}>{cooldown>0?c.resendIn(cooldown):c.resend}</button>
   <Link href={'/register'+joinQuery} className="link-button">{c.changeEmail}</Link>
  </div>
  <p className="field-hint">{c.spam}</p>
 </AuthShell>;
}
