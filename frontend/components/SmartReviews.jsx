'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {CalendarClock,ArrowRight,RefreshCcw} from 'lucide-react';
import {api} from '../lib/api';
import {t16} from '../lib/v16';
export default function SmartReviews({topics,locale,compact=false}){
 const [data,setData]=useState(null),[error,setError]=useState('');const tx=k=>t16(locale,k);
 useEffect(()=>{let active=true;api('/reviews').then(x=>{if(active)setData(x)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 const names=key=>topics?.find(x=>x.key===key)?.name?.[locale]||key;
 const date=dt=>new Date(dt).toLocaleDateString(locale==='uz'?'uz-UZ':locale==='en'?'en-US':'ru-RU');
 const cards=[...(data?.due||[]),...(data?.upcoming||[])].slice(0,compact?3:12);
 return <section className="panel smart-review-panel"><div className="panel-title"><div><h3><CalendarClock size={19}/>{tx('smartRevision')}</h3><p>{tx('smartRevisionHint')}</p></div><RefreshCcw size={19}/></div>
 {error&&<p className="error-message">{error}</p>}
 {!error&&data&&(!cards.length?<p className="muted-text">{tx('reviewNone')}</p>:<div className="revision-list">{cards.map(c=><div className="revision-item" key={c.id}><div><strong>{names(c.topic)}</strong><small>{c.due?tx('dueNow'):`${tx('reviewSchedule')}: ${date(c.dueAt)}`}</small></div><Link href={`/app/practice?topic=${encodeURIComponent(c.topic)}`} className="button button-outline button-sm">{tx('goPractice')} <ArrowRight size={15}/></Link></div>)}</div>)}
 </section>;
}
