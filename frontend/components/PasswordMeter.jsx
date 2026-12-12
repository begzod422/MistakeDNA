'use client';
import {Check,Circle} from 'lucide-react';
import {authCopy} from '../lib/auth-copy';
import {passwordChecks,passwordScore} from '../lib/auth-helpers';

// Live strength bar and requirement list. `flag` turns unmet rules red once the person has left the field.
export default function PasswordMeter({locale,password,flag=false}){
 const a=authCopy(locale),checks=passwordChecks(password),score=passwordScore(password);
 const cls=ok=>ok?'ok':flag?'bad':'';
 return <>
  {password&&<div className="pw-meter" aria-live="polite"><div className={'pw-bars s'+score}><i/><i/><i/><i/></div><span className={'pw-label s'+score}>{a.strength[score]}</span></div>}
  <ul className="pw-rules">
   <li className={cls(checks.length)}>{checks.length?<Check size={13}/>:<Circle size={11}/>}{a.pwLength}</li>
   <li className={cls(checks.mix)}>{checks.mix?<Check size={13}/>:<Circle size={11}/>}{a.pwMix}</li>
  </ul>
 </>;
}
