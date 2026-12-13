'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,AtSign,Eye,EyeOff,LockKeyhole,UserRound,MessageCircle,Info,KeyRound,Loader2} from 'lucide-react';
import {api} from '../lib/api';
import {getT} from '../lib/i18n';
import {tExtra,errorInLanguage} from '../lib/copy';
import {TELEGRAM_BOT_URL} from '../lib/support';
import useLocale from '../lib/useLocale';
import {t18} from '../lib/v18';
import {authCopy,codeCopy} from '../lib/auth-copy';
import {banMessage} from '../lib/admin-copy';
import AuthShell from './AuthShell';
import PasswordMeter from './PasswordMeter';
import {redirectAfterAuth as goHome,joinFromUrl} from '../lib/auth-redirect';
import {suggestEmail,validateSignUp} from '../lib/auth-helpers';

const JOIN_RE=/^[A-Z0-9]{6,16}$/i;

export default function AuthForm({mode}){
 const router=useRouter();
 const [locale,setLocale]=useLocale();
 const t=getT(locale),tx=k=>tExtra(locale,k),a=authCopy(locale);
 const [name,setName]=useState('');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [show,setShow]=useState(false);
 const [role,setRole]=useState('student');
 const [invite,setInvite]=useState('');
 const [agree,setAgree]=useState(false);
 const [touched,setTouched]=useState({});
 const [submitted,setSubmitted]=useState(false);
 const [serverField,setServerField]=useState(null); // {field,code}
 const [ban,setBan]=useState(null);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState('');
 const [config,setConfig]=useState(null);
 const [joinCode,setJoinCode]=useState('');
 const [resetDone,setResetDone]=useState(false);
 const isLogin=mode==='login';
 const touch=k=>setTouched(x=>({...x,[k]:true}));

 useEffect(()=>{const q=new URLSearchParams(window.location.search);const join=q.get('join');if(JOIN_RE.test(join||''))setJoinCode(join.toUpperCase());if(q.get('reset')==='1')setResetDone(true)},[]);
 useEffect(()=>{
  let alive=true;
  api('/config').then(x=>{if(alive)setConfig(x)}).catch(()=>{});
  api('/auth/session').then(x=>{if(alive&&x.user){const join=new URLSearchParams(window.location.search).get('join');router.replace(x.user.role==='student'&&JOIN_RE.test(join||'')?'/app/plan?join='+encodeURIComponent(join):x.user.role==='teacher'?'/app/teacher':'/app/dashboard')}}).catch(()=>{});
  return ()=>{alive=false};
 },[router]);

 const errors=useMemo(()=>isLogin?{}:validateSignUp({name,email,password,role,invite,agree}),[isLogin,name,email,password,role,invite,agree]);
 const emailHint=!isLogin&&!errors.email?suggestEmail(email):null;
 // Empty fields are only flagged on submit. Flagging them on blur would shift the layout under the
 // cursor and swallow the click on the submit button; filled fields are checked as soon as they lose focus.
 const filled={name,email,password,invite};
 const shown=k=>!isLogin&&(submitted||(touched[k]&&!!filled[k]))&&errors[k];
 const errorText={
  name:a.nameErr,email:a.emailErr,agree:a.agreeErr,invite:a.inviteErr,
  length:a.pwErrLength,mix:a.pwErrMix,common:a.pwErrCommon
 };
 const emailProblem=serverField?.field==='email'?a.taken:shown('email')?a.emailErr:'';
 const inviteProblem=serverField?.field==='invite'?a.inviteWrong:shown('invite')?a.inviteErr:'';
 const passwordProblem=serverField?.field==='password'?errorText[serverField.code]:submitted&&errors.password?errorText[errors.password]:'';
 const pwTouched=!isLogin&&touched.password&&!!password;

 const redirectAfterAuth=user=>goHome(router,user);
 const verifyUrl=(address,mailFailed=false)=>'/verify?email='+encodeURIComponent(address)+(joinFromUrl()?'&join='+encodeURIComponent(joinFromUrl()):'')+(mailFailed?'&mailFailed=1':'');

 async function submit(e){
  e.preventDefault();if(loading)return;
  setError('');setServerField(null);setBan(null);
  if(!isLogin){
   setSubmitted(true);
   const first=['name','email','password','invite','agree'].find(k=>errors[k]);
   if(first){document.getElementById('f-'+first)?.focus();return}
   if(role==='teacher'&&config?.teacherRegistrationEnabled===false){setError('TEACHER_REGISTRATION_DISABLED');return}
  }
  setLoading(true);
  try{
   const body=isLogin?{email:email.trim(),password}:{name:name.trim(),email:email.trim(),password,role,teacherCode:invite.trim(),locale,acceptTerms:true};
   const result=await api(isLogin?'/auth/login':'/auth/register',{method:'POST',body});
   if(result.verificationRequired){router.push(verifyUrl(result.email||email.trim(),result.mailFailed));return}
   if(isLogin&&result.user.locale!==locale){
    // Sign-in must succeed even if a language preference update fails.
    await api('/auth/preferences',{method:'PATCH',body:{locale}}).catch(()=>{});
   }
   redirectAfterAuth(result.user);
  }catch(err){
   const m=err.message;
    if(err.ban){setBan(err.ban);return}
   if(isLogin&&m==='Email not verified'){router.push(verifyUrl(email.trim()));return}
   if(!isLogin&&m==='Email already registered'){setServerField({field:'email'});document.getElementById('f-email')?.focus()}
   else if(!isLogin&&m==='TEACHER_CODE_INVALID')setServerField({field:'invite'});
   else if(!isLogin&&m==='Password is too common')setServerField({field:'password',code:'common'});
   else if(!isLogin&&m==='Password must contain a letter and a number')setServerField({field:'password',code:'mix'});
   else setError(m);
  }finally{setLoading(false)}
 }

 const fieldProps=(k,problem)=>({id:'f-'+k,'aria-invalid':problem?'true':undefined,'aria-describedby':problem?'e-'+k:undefined,className:problem?'invalid':undefined,onBlur:()=>touch(k)});
 const FieldError=({id,children,reserve})=>children?<p className="field-error" id={'e-'+id} role="alert">{children}</p>:reserve&&!isLogin?<p className="field-error empty" aria-hidden="true">&nbsp;</p>:null;

 return <AuthShell locale={locale} setLocale={setLocale} kicker={tx('authWelcome')} title={tx(isLogin?'authLoginTitle':'authRegisterTitle')} desc={tx(isLogin?'authLoginDesc':'authRegisterDesc')}>
    <form onSubmit={submit} className="auth-form" noValidate={!isLogin}>
     {!isLogin&&<div className="role-switch" role="group" aria-label={a.role}>
      <button type="button" aria-pressed={role==='student'} className={role==='student'?'active':''} onClick={()=>{setRole('student');setError('');setServerField(null)}}>{t('roleStudent')}</button>
      <button type="button" aria-pressed={role==='teacher'} className={role==='teacher'?'active':''} onClick={()=>{setRole('teacher');setError('');setServerField(null)}}>{t('roleTeacher')}</button>
     </div>}
     {!isLogin&&<div className="auth-role-hint"><Info size={16}/><span>{tx(role==='student'?'studentRoleExplainer':'teacherRoleExplainer')}</span></div>}
     {!isLogin&&<label>{t('yourName')}<div className="input-icon"><UserRound size={18}/><input {...fieldProps('name',shown('name'))} required minLength={2} maxLength={60} autoComplete="name" autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder={a.name}/></div><FieldError id="name" reserve>{shown('name')&&a.nameErr}</FieldError></label>}
     {!isLogin&&role==='teacher'&&<label>{t('teacherCode')}<div className="input-icon"><KeyRound size={18}/><input {...fieldProps('invite',inviteProblem)} value={invite} onChange={e=>{setInvite(e.target.value);setServerField(null)}} placeholder={tx('teacherInvitePlaceholder')} autoComplete="off"/></div><FieldError id="invite" reserve>{inviteProblem}</FieldError>
      {config?.teacherRegistrationEnabled===false&&<div className="auth-role-warning">{tx('teacherInviteSetup')}</div>}</label>}
     <label>{t('email')}<div className="input-icon"><AtSign size={18}/><input {...(isLogin?{}:fieldProps('email',emailProblem))} type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} autoFocus={isLogin} value={email} onChange={e=>{setEmail(e.target.value);setServerField(null)}} placeholder="you@example.com"/></div>
      <FieldError id="email" reserve={!emailHint}>{emailProblem&&<>{emailProblem} {serverField?.field==='email'&&<Link href={'/login'+(joinCode?'?join='+encodeURIComponent(joinCode):'')}>{a.signInInstead}</Link>}</>}</FieldError>
      {emailHint&&<p className="field-hint">{a.didYouMean} <button type="button" className="link-button" onClick={()=>setEmail(emailHint)}>{emailHint}</button>? </p>}
     </label>
     <label>{t('password')}<div className="input-icon"><LockKeyhole size={18}/><input {...(isLogin?{}:fieldProps('password',passwordProblem||(pwTouched&&errors.password)))} type={show?'text':'password'} required minLength={isLogin?1:8} maxLength={128} autoComplete={isLogin?'current-password':'new-password'} value={password} onChange={e=>{setPassword(e.target.value);setServerField(null)}} placeholder={isLogin?tx('passwordPlaceholder'):a.pwHint}/><button className="eye" type="button" onClick={()=>setShow(!show)} aria-label={show?a.hide:a.show}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
      <FieldError id="password">{passwordProblem}</FieldError>
      {!isLogin&&<PasswordMeter locale={locale} password={password} flag={pwTouched}/>}
     </label>
     {!isLogin&&<div className="agree-row">
      <label className="agree"><input {...fieldProps('agree',shown('agree'))} type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}/><span>{a.agreePrefix} <Link href="/terms" target="_blank">{t18(locale,'terms')}</Link> {a.agreeAnd} <Link href="/privacy" target="_blank">{t18(locale,'privacy')}</Link></span></label>
      <FieldError id="agree">{shown('agree')&&a.agreeErr}</FieldError>
     </div>}
     {resetDone&&isLogin&&<div className="auth-notice" role="status">{codeCopy(locale).resetDone}</div>}
     {ban&&<div className="error-message ban-notice" role="alert"><div><b>{banMessage(ban,locale).title}</b><p>{banMessage(ban,locale).lines.join(' ')}</p></div></div>}
     {error&&<div className="error-message" role="alert">{errorInLanguage(error,locale)}</div>}
     <button type="submit" disabled={loading} className="button button-primary button-wide">{loading?<><Loader2 size={18} className="spin"/>{isLogin?tx('loading'):a.creating}</>:<>{tx(isLogin?'authSignIn':'authSignUp')}<ArrowRight size={18}/></>}</button>
    </form>

    <p className="auth-switch">{tx(isLogin?'joinPrompt':'alreadyPrompt')} <Link href={(isLogin?'/register':'/login')+(joinCode?'?join='+encodeURIComponent(joinCode):'')}>{tx(isLogin?'registerLink':'signInLink')}</Link></p>
    {config?.demo&&<div className="demo-credentials"><strong>{tx('demoTitle')}</strong><span>{tx('demoStudent')}: <code>student@demo.test</code></span><span>{tx('demoTeacher')}: <code>teacher@demo.test</code></span><span>{tx('demoPassword')}: <code>Demo12345!</code></span></div>}
    {isLogin&&<Link href={'/forgot-password'+(email.trim()?'?email='+encodeURIComponent(email.trim()):'')} className="auth-forgot">{t18(locale,'forgot')}</Link>}
    <div className="auth-help-actions"><Link href="/support" className="auth-help-link">{tx('helpLink')}</Link><a className="auth-help-link" href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/>{tx('askTelegram')}</a></div>
 </AuthShell>;
}
