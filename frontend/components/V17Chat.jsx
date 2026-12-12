'use client';
import {useEffect,useState} from 'react';
import {api} from '../lib/api';
import {t17,formatMoment} from '../lib/v17';
export default function V17Chat({classId,studentId,locale}){
 const [data,setData]=useState(null),[text,setText]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const tx=k=>t17(locale,k);
 async function refresh(){if(!classId||!studentId)return;try{setData(await api(`/chats/${classId}/${studentId}`))}catch(e){setError(e.message)}}
 useEffect(()=>{setData(null);setError('');refresh()},[classId,studentId]);
 async function send(e){e.preventDefault();if(text.trim().length<2)return;setBusy(true);setError('');try{await api(`/chats/${classId}/${studentId}`,{method:'POST',body:{text:text.trim()}});setText('');await refresh()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('chat')}</h3><p>{tx('chatHint')}</p></div></div>{error&&<p className="error-message" role="alert">{error}</p>}
 <div className="v17-chat-list" aria-live="polite">{data?.messages.length?data.messages.map(m=><div className={`v17-message ${m.senderId===data.me?'v17-mine':''}`} key={m.id}><p>{m.text}</p><small>{formatMoment(m.createdAt,locale)}</small></div>):<p className="muted-text">{tx('noMessages')}</p>}</div>
 <form onSubmit={send} className="v17-chat-form"><textarea value={text} minLength={2} maxLength={800} rows={2} placeholder={tx('writeMessage')} onChange={e=>setText(e.target.value)}/><button className="button button-primary" type="submit" disabled={busy||text.trim().length<2}>{tx('sendMessage')}</button><button type="button" className="button button-outline" onClick={refresh}>{tx('refreshMessages')}</button></form></section>
}
