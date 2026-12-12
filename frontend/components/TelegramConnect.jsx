'use client';
import {useEffect,useState} from 'react';
import {MessageCircle,Link2,Unlink,RefreshCw} from 'lucide-react';
import {api} from '../lib/api';
import {t16} from '../lib/v16';
import {TELEGRAM_BOT_URL} from '../lib/support';
export default function TelegramConnect({locale}){
 const [status,setStatus]=useState(null),[botConfigured,setBotConfigured]=useState(null),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const tx=k=>t16(locale,k);
 async function check(){setError('');try{const res=await api('/telegram/status');setStatus(res.linked);setBotConfigured(res.botConfigured);if(res.linked)setCode('')}catch(e){setError(e.message)}}
 useEffect(()=>{let active=true;api('/telegram/status').then(d=>{if(active)setStatus(d.linked);setBotConfigured(d.botConfigured)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 async function create(){setBusy(true);setError('');try{const r=await api('/telegram/link-code',{method:'POST'});setCode(r.code)}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function unlink(){setBusy(true);try{await api('/telegram/unlink',{method:'POST'});setStatus(false);setCode('')}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel telegram-connect-panel"><div className="panel-title"><div><h3><MessageCircle size={19}/>{tx('telegramTitle')}</h3><p>{tx('telegramHint')}</p></div><Link2 size={19}/></div>
 <p className="telegram-status">{status?tx('telegramConnected'):tx('telegramDisconnected')}</p>
 {error&&<p className="error-message">{error}</p>}{botConfigured===false&&<p className="muted-text">{tx('telegramNotReady')}</p>}
 {code&&!status&&<div className="telegram-code"><small>{tx('telegramCodeLabel')}</small><code>/link {code}</code><small>{tx('telegramCodeExpires')}</small></div>}
 <div className="telegram-actions"><a href={TELEGRAM_BOT_URL} target="_blank" rel="noopener noreferrer" className="button button-outline"><MessageCircle size={16}/>{tx('telegramOpen')}</a>
 {status?<button type="button" className="button button-outline" onClick={unlink} disabled={busy}><Unlink size={16}/>{tx('telegramUnlink')}</button>:<button type="button" className="button button-primary" disabled={busy||botConfigured!==true} onClick={create}><Link2 size={16}/>{tx('telegramGetCode')}</button>}
 <button type="button" className="button button-outline" onClick={check} aria-label={tx('telegramCheck')} title={tx('telegramCheck')}><RefreshCw size={17}/></button></div>
 </section>;
}
