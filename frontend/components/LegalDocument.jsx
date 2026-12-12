'use client';
import Link from 'next/link';
import {ArrowLeft,ShieldCheck,ScrollText} from 'lucide-react';
import Brand from './Brand';
import LanguageSwitcher from './LanguageSwitcher';
import useLocale from '../lib/useLocale';
import {t18} from '../lib/v18';
import {tExtra} from '../lib/copy';
import {TELEGRAM_BOT_URL} from '../lib/support';
export default function LegalDocument({type}){
 const [locale,setLocale]=useLocale();
 const tx=k=>t18(locale,k),privacy=type==='privacy';
 return <div className="legal-page"><header className="support-header container"><Brand/><div className="support-header-actions"><LanguageSwitcher value={locale} onChange={setLocale}/><Link href="/" className="button button-outline button-sm"><ArrowLeft size={16}/>{tExtra(locale,'backHome')}</Link></div></header>
 <main className="container legal-main"><div className="legal-header">{privacy?<ShieldCheck size={32}/>:<ScrollText size={32}/>}<h1>{tx(privacy?'privacy':'terms')}</h1><p>{tx('legalUpdated')}</p></div>
 <div className="legal-list">{tx(privacy?'privacySections':'termsSections').map(([heading,body],i)=><section key={i}><h2>{i+1}. {heading}</h2><p>{body}</p></section>)}</div>
 <p className="legal-warning">{tx('legalNotice')}</p><div className="legal-links"><Link href={privacy?'/terms':'/privacy'}>{tx(privacy?'terms':'privacy')}</Link><Link href="/support">{tExtra(locale,'support')}</Link><a href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer">Telegram</a></div></main></div>
}
