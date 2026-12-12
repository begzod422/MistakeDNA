'use client';
import Link from 'next/link';
import Brand from '../components/Brand';
import LanguageSwitcher from '../components/LanguageSwitcher';
import useLocale from '../lib/useLocale';
const copy={
 ru:{title:'Страница не найдена',desc:'Похоже, эта ссылка больше не работает или адрес введён с ошибкой.',home:'На главную',help:'Поддержка'},
 uz:{title:'Sahifa topilmadi',desc:'Bu havola ishlamayapti yoki manzil noto‘g‘ri kiritilgan.',home:'Bosh sahifa',help:'Yordam'},
 en:{title:'Page not found',desc:'This link may be broken, or the address may contain a typo.',home:'Go home',help:'Support'}
};
export default function NotFound(){
 const [locale,setLocale]=useLocale();const t=copy[locale]||copy.ru;
 return <main className="mdna-status-page"><div className="mdna-status-card"><Brand/><div style={{display:'flex',justifyContent:'center',marginTop:20}}><LanguageSwitcher value={locale} onChange={setLocale}/></div><h1>404 — {t.title}</h1><p>{t.desc}</p><div className="mdna-status-actions"><Link className="button button-primary" href="/">{t.home}</Link><Link className="button button-outline" href="/support">{t.help}</Link></div></div></main>;
}
