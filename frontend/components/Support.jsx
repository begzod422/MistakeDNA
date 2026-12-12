'use client';
import LanguageSwitcher from './LanguageSwitcher';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,BookOpen,Headphones,MessageCircle,PhoneCall,ShieldCheck} from 'lucide-react';
import Brand from './Brand';
import useLocale from '../lib/useLocale';
import {getT} from '../lib/i18n';
import {tExtra} from '../lib/copy';
import {TELEGRAM_BOT_URL as link,SUPPORT_NUMBER as number,SUPPORT_TEL} from '../lib/support';
import {t18} from '../lib/v18';
import ConnectionStatus from './ConnectionStatus';
export default function Support(){
 const [locale,setLocale]=useLocale();const t=getT(locale);const tx=k=>tExtra(locale,k);
 return <div className="support-page">
 <header className="support-header container"><Brand/><div className="support-header-actions"><LanguageSwitcher value={locale} onChange={setLocale}/><Link href="/" className="button button-outline button-sm"><ArrowLeft size={16}/>{tx('backHome')}</Link></div></header>
 <main className="support-content container"><div className="support-heading"><span className="support-eyebrow"><Headphones size={17}/> MistakeDNA Support</span><h1>{tx('supportTitle')}</h1><p>{tx('supportSubtitle')}</p></div>
 <div className="support-actions">
  <div className="support-action-card"><span className="support-action-icon"><MessageCircle size={27}/></span><h2>Telegram</h2><p>{tx('supportDescribe')}</p><a className="button button-primary" href={link} target="_blank" rel="noopener noreferrer">{tx('supportBot')} <ArrowRight size={17}/></a></div>
  {SUPPORT_TEL&&<div className="support-action-card"><span className="support-action-icon"><PhoneCall size={27}/></span><h2>{tx('supportCall')}</h2><a className="support-phone" href={SUPPORT_TEL}>{number}</a><p>{tx('supportHours')}</p><a className="button button-primary" href={SUPPORT_TEL}><PhoneCall size={17}/>{tx('supportCall')}</a></div>}
 </div>
 <ConnectionStatus locale={locale}/>
 <section id="account-help" className="support-faq"><div className="support-recovery">{t18(locale,'supportRecovery')}</div><h2><BookOpen size={24}/> {tx('supportFAQ')}</h2><div className="support-faq-items">{[1,2,3,4,5,6].map(n=><details key={n}><summary>{tx(`supportFAQ${n}`)}</summary><p>{tx(`supportFAQ${n}A`)}</p></details>)}</div></section>
 <div className="support-privacy"><ShieldCheck size={21}/><p>{tx('supportDescribe')}</p></div>
 <nav className="legal-links"><Link href="/privacy">{t18(locale,'privacy')}</Link><Link href="/terms">{t18(locale,'terms')}</Link></nav>
 </main><footer className="support-footer">© 2026 MistakeDNA</footer></div>
}
