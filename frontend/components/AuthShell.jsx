'use client';
import {Sparkles,ShieldCheck} from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import Brand from './Brand';
import {tExtra} from '../lib/copy';

// Shared frame for sign in, sign up, code confirmation and password reset.
export default function AuthShell({locale,setLocale,kicker,title,desc,children}){
 const tx=k=>tExtra(locale,k);
 return <div className="auth-screen">
  <div className="auth-left">
   <div className="auth-brand"><Brand/></div>
   <div className="auth-art"><span className="eyebrow"><Sparkles size={14}/>{tx('authEyebrow')}</span>
    <h1>{tx('authHeadlineA')} <em>{tx('authHeadlineB')}</em></h1>
    <p>{tx('authDesc')}</p>
    <div className="auth-visual"><div className="auth-circle a"/><div className="auth-circle b"/><div className="auth-check"><ShieldCheck size={19}/>{tx('authPace')}</div></div>
   </div>
   <div className="auth-bottom">{tx('authBottom')}</div>
  </div>
  <div className="auth-right"><div className="auth-mobile-brand"><Brand/></div>
   <div className="auth-form-container">
    <div className="auth-languages"><LanguageSwitcher value={locale} onChange={setLocale}/></div>
    <span className="form-kicker">{kicker}</span>
    <h2>{title}</h2>
    <p>{desc}</p>
    {children}
   </div>
  </div>
 </div>;
}
