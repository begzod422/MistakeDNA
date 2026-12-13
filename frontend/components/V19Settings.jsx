'use client';
import {useEffect,useState} from 'react';
import {formatShortDate} from '../lib/admin-copy';
import {api} from '../lib/api';
import {t19} from '../lib/v19';
const storageKey='mistakedna-accessibility-v19';
const base={largerText:false,contrast:false,reduceMotion:false};
export function applyAccessibility(value){if(typeof document==='undefined')return;document.documentElement.dataset.mdnaLarge=value.largerText?'true':'false';document.documentElement.dataset.mdnaContrast=value.contrast?'true':'false';document.documentElement.dataset.mdnaMotion=value.reduceMotion?'reduce':'auto';}
export function AccessibilitySettings({locale}){
 const [prefs,setPrefs]=useState(base);const tx=k=>t19(locale,k);
 useEffect(()=>{let data=base;try{data={...base,...JSON.parse(localStorage.getItem(storageKey)||'{}')}}catch{}setPrefs(data);applyAccessibility(data)},[]);
 function change(k,v){const next={...prefs,[k]:v};setPrefs(next);applyAccessibility(next);try{localStorage.setItem(storageKey,JSON.stringify(next))}catch{}}
 return <section className="panel v19-card"><div className="panel-title"><div><h3>{tx('accessibility')}</h3><p>{tx('accessDesc')}</p></div></div>{[['largerText','largerText'],['contrast','contrast'],['reduceMotion','reduceMotion']].map(([key,label])=><label className="v19-toggle" key={key}><input type="checkbox" checked={prefs[key]} onChange={e=>change(key,e.target.checked)}/>{tx(label)}</label>)}</section>;
}
export function WeeklySettings({locale}){
 const [state,setState]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),tx=k=>t19(locale,k);
 useEffect(()=>{let active=true;api('/v19/weekly').then(s=>active&&setState(s)).catch(e=>active&&setError(e.message));return()=>{active=false}},[]);
 async function change(){setBusy(true);setError('');try{const x=await api('/v19/weekly',{method:'PATCH',body:{enabled:!state.enabled}});setState(s=>({...s,enabled:x.enabled}))}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel v19-card"><div className="panel-title"><div><h3>{tx('weekly')}</h3><p>{tx('weeklyDesc')}</p></div></div>{error&&<p role="alert" className="error-message">{error}</p>}{state&&!state.linked&&<p className="muted-text">{tx('notLinked')}</p>}{state&&<button className="button button-outline" disabled={!state.linked||busy} type="button" onClick={change}>{tx(state.enabled?'weeklyOff':'weeklyOn')}</button>}</section>;
}
export function SupportTickets({locale}){
 const [tickets,setTickets]=useState([]),[category,setCategory]=useState('question'),[subject,setSubject]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);const tx=k=>t19(locale,k);
 async function reload(){try{const data=await api('/v19/support/tickets');setTickets(data.tickets)}catch(e){setError(e.message)}}
 useEffect(()=>{reload()},[]);
 async function submit(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{await api('/v19/support/tickets',{method:'POST',body:{category,subject,message}});setSubject('');setMessage('');setNotice(tx('ticketSent'));await reload()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel v19-card"><div className="panel-title"><div><h3>{tx('supportCenter')}</h3><p>{tx('supportDesc')}</p></div></div><p className="muted-text">{tx('supportSafety')}</p><form onSubmit={submit} className="v19-form"><label>{tx('category')}<select value={category} onChange={e=>setCategory(e.target.value)}><option value="question">{tx('question')}</option><option value="bug">{tx('bug')}</option><option value="idea">{tx('idea')}</option></select></label><label>{tx('subject')}<input required minLength={4} maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)}/></label><label>{tx('details')}<textarea required minLength={10} maxLength={1200} rows={3} value={message} onChange={e=>setMessage(e.target.value)}/></label><button type="submit" disabled={busy} className="button button-primary">{tx('sendTicket')}</button></form>{error&&<p role="alert" className="error-message">{error}</p>}{notice&&<p role="status" className="success-message">{notice}</p>}{!tickets.length?<p className="muted-text">{tx('noTickets')}</p>:<div className="v19-ticket-list">{tickets.map(t=><details className="v19-details" key={t.id}><summary>{t.subject} · {tx(t.status==='answered'?'answered':'open')} · {formatShortDate(t.createdAt,locale)}</summary><p>{t.reply||tx('open')}</p></details>)}</div>}</section>;
}
