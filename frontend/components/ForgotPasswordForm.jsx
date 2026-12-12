'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,AtSign,Eye,EyeOff,Loader2,LockKeyhole} from 'lucide-react';
import AuthShell from './AuthShell';
import CodeInput from './CodeInput';
import PasswordMeter from './PasswordMeter';
import {api} from '../lib/api';
import useLocale from '../lib/useLocale';
import {getT} from '../lib/i18n';
import {authCopy,codeCopy,codeErrorText} from '../lib/auth-copy';
import {EMAIL_RE,passwordChecks} from '../lib/auth-helpers';

const COOLDOWN=60;
export default function ForgotPasswordForm(){
 const router=useRouter();
 const [locale,setLocale]=useLocale();
 const t=getT(locale),a=authCopy(locale),c=codeCopy(locale);
 const [step,setStep]=useState('email'); // 'email' -> 'reset'
 const [email,setEmail]=useState('');
 const [code,setCode]=useState('');
 const [password,setPassword]=useState('');
 const [show,setShow]=useState(false);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [codeError,setCodeError]=useState('');
 const [pwTouched,setPwTouched]=useState(false);
 const [notice,setNotice]=useState('');
 const [cooldown,setCooldown]=useState(0);
 const [focusKey,setFocusKey]=useState(0);

 useEffect(()=>{const e=new URLSearchParams(window.location.search).get('email');if(e)setEmail(e.trim())},[]);
 useEffect(()=>{if(cooldown<=0)return;const id=setTimeout(()=>setCooldown(x=>x-1),1000);return ()=>clearTimeout(id)},[cooldown]);

 const emailOk=EMAIL_RE.test(email.trim());
 const pc=passwordChecks(password);
 const passwordOk=pc.length&&pc.mix&&!pc.common;

 async function sendCode(e){
  e?.preventDefault();
  if(loading)return;
  if(!emailOk){setError(a.emailErr);document.getElementById('f-forgot-email')?.focus();return}
  setLoading(true);setError('');setNotice('');
  try{
   await api('/auth/forgot-password',{method:'POST',body:{email:email.trim()}});
   setStep('reset');setCooldown(COOLDOWN);setCode('');setFocusKey(k=>k+1);
  }catch(err){setError(codeErrorText(err.message,locale))}
  finally{setLoading(false)}
 }
 async function resend(){
  if(cooldown>0)return;
  setError('');setCodeError('');setNotice('');
  try{await api('/auth/forgot-password',{method:'POST',body:{email:email.trim()}});setNotice(c.resent);setCooldown(COOLDOWN);setCode('');setFocusKey(k=>k+1)}
  catch(err){setError(codeErrorText(err.message,locale))}
 }
 async function reset(e){
  e.preventDefault();
  if(loading)return;
  setError('');setCodeError('');setPwTouched(true);
  if(code.length!==6){setCodeError(c.codeIncomplete);setFocusKey(k=>k+1);return}
  if(!passwordOk){document.getElementById('f-new-password')?.focus();return}
  setLoading(true);
  try{
   await api('/auth/reset-password',{method:'POST',body:{email:email.trim(),code,password}});
   router.replace('/login?reset=1');
  }catch(err){
   if(err.message==='Password is too common'||err.message==='Password must contain a letter and a number'||err.message.startsWith('Password must have'))setError(a.pwErrCommon);
   else{setCodeError(codeErrorText(err.message,locale));setCode('');setFocusKey(k=>k+1)}
   setLoading(false);
  }
 }

 if(step==='email')return <AuthShell locale={locale} setLocale={setLocale} kicker={c.forgotKicker} title={c.forgotTitle} desc={c.forgotDesc}>
  <form className="auth-form" onSubmit={sendCode} noValidate>
   <label>{t('email')}<div className="input-icon"><AtSign size={18}/><input id="f-forgot-email" className={error?'invalid':undefined} type="email" required autoFocus autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={email} onChange={e=>{setEmail(e.target.value);setError('')}} placeholder="you@example.com"/></div>
    {error&&<p className="field-error" role="alert">{error}</p>}
   </label>
   <button type="submit" disabled={loading} className="button button-primary button-wide">{loading?<><Loader2 size={18} className="spin"/>{c.sending}</>:<>{c.sendCode}<ArrowRight size={18}/></>}</button>
  </form>
  <p className="auth-switch"><Link href="/login">{c.backToLogin}</Link></p>
 </AuthShell>;

 return <AuthShell locale={locale} setLocale={setLocale} kicker={c.forgotKicker} title={c.resetTitle} desc={c.resetDesc(email.trim())}>
  <form className="auth-form" onSubmit={reset} noValidate>
   <div>
    <div className="code-field"><span>{c.codeLabel}</span></div>
    <CodeInput value={code} onChange={v=>{setCode(v);setCodeError('')}} disabled={loading} invalid={!!codeError} label={c.codeLabel} focusKey={focusKey}/>
    {codeError&&<p className="field-error" role="alert">{codeError}</p>}
   </div>
   <label>{c.newPassword}<div className="input-icon"><LockKeyhole size={18}/><input id="f-new-password" className={error?'invalid':undefined} type={show?'text':'password'} required maxLength={128} autoComplete="new-password" value={password} onChange={e=>{setPassword(e.target.value);setError('')}} onBlur={()=>setPwTouched(true)} placeholder={a.pwHint}/><button className="eye" type="button" onClick={()=>setShow(!show)} aria-label={show?a.hide:a.show}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
    <PasswordMeter locale={locale} password={password} flag={pwTouched&&!!password}/>
   </label>
   {error&&<div className="error-message" role="alert">{error}</div>}
   {notice&&<div className="auth-notice" role="status">{notice}</div>}
   <p className="field-hint">{c.signedOutNote}</p>
   <button type="submit" disabled={loading} className="button button-primary button-wide">{loading?<><Loader2 size={18} className="spin"/>{c.saving}</>:<>{c.savePassword}<ArrowRight size={18}/></>}</button>
  </form>
  <div className="code-actions">
   <button type="button" className="link-button" onClick={resend} disabled={cooldown>0}>{cooldown>0?c.resendIn(cooldown):c.resend}</button>
   <button type="button" className="link-button" onClick={()=>{setStep('email');setError('');setCodeError('');setNotice('')}}>{c.changeEmail}</button>
  </div>
  <p className="field-hint">{c.spam}</p>
  <p className="auth-switch"><Link href="/login">{c.backToLogin}</Link></p>
 </AuthShell>;
}
