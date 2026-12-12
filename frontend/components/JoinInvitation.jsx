'use client';
import {useEffect} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {UsersRound,ArrowRight} from 'lucide-react';
import Brand from './Brand';
import useLocale from '../lib/useLocale';
import LanguageSwitcher from './LanguageSwitcher';
import {t18} from '../lib/v18';
import {api} from '../lib/api';
export default function JoinInvitation({code}){
 const router=useRouter(),[locale,setLocale]=useLocale(),tx=k=>t18(locale,k);
 useEffect(()=>{if(!code)return;let alive=true;api('/auth/session').then(x=>{if(alive&&x.user?.role==='student')router.replace('/app/plan?join='+encodeURIComponent(code))}).catch(()=>{});return()=>{alive=false}},[code,router]);
 const query=code?'?join='+encodeURIComponent(code):'';
 return <div className="legal-page"><header className="support-header container"><Brand/><LanguageSwitcher value={locale} onChange={setLocale}/></header><main className="container join-invitation"><UsersRound size={43}/><h1>{tx('joinInviteTitle')}</h1><p>{code?tx('joinInviteDesc'):tx('joinInviteDesc')}</p>{code&&<strong>{code}</strong>}<div className="mini-buttons"><Link className="button button-primary" href={'/register'+query}>{tx('joinRegister')}<ArrowRight size={16}/></Link><Link className="button button-outline" href={'/login'+query}>{tx('joinLogin')}</Link></div></main></div>;
}
