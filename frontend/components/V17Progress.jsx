'use client';
import {useEffect,useState} from 'react';
import {api} from '../lib/api';
import {t17,formatMoment} from '../lib/v17';
export function ProgressComparison({locale}){
 const [days,setDays]=useState(7),[data,setData]=useState(null),[error,setError]=useState('');const tx=k=>t17(locale,k);
 useEffect(()=>{let alive=true;setData(null);api(`/progress/compare?days=${days}`).then(x=>{if(alive)setData(x)}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false}},[days]);
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('comparison')}</h3><p>{tx('comparisonHint')}</p></div></div><div className="v17-tabs"><button className={`button button-outline button-sm ${days===7?'v17-active':''}`} onClick={()=>setDays(7)}>{tx('last7')}</button><button className={`button button-outline button-sm ${days===30?'v17-active':''}`} onClick={()=>setDays(30)}>{tx('last30')}</button></div>{error&&<p className="error-message">{error}</p>}{data?<div className="v17-two-stats"><div><span>{tx('previousPeriod')}</span><strong>{data.previous.accuracy===null?'—':`${data.previous.accuracy}%`}</strong><small>{data.previous.tests} {tx('tests')}</small></div><div><span>{tx('currentPeriod')}</span><strong>{data.current.accuracy===null?'—':`${data.current.accuracy}%`}</strong><small>{data.current.tests} {tx('tests')}</small></div><p>{data.comparable?`${data.delta>0?'+':''}${data.delta}%`:tx('notEnough')}</p></div>:<p className="muted-text">...</p>}</section>
}
export function HomeworkCalendar({locale,topics=[]}){
 const [items,setItems]=useState([]),[error,setError]=useState('');const tx=k=>t17(locale,k);
 useEffect(()=>{api('/calendar').then(x=>setItems(x.assignments)).catch(e=>setError(e.message))},[]);
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('calendar')}</h3><p>{tx('calendarHint')}</p></div></div>{error&&<p className="error-message">{error}</p>}{items.length?<div className="v17-calendar-list">{items.map(x=><div key={x.id} className="v17-calendar-row"><div><b>{x.title}</b><p>{topics.find(t=>t.key===x.topic)?.name?.[locale]||x.topic} · {tx('dueDate')}: {x.dueAt?formatMoment(x.dueAt,locale):tx('noDeadline')}</p></div><span className={x.completed?'score-good':x.dueAt&&Date.parse(x.dueAt)<Date.now()?'score-low':'muted-text'}>{x.completed?tx('completed'):x.dueAt&&Date.parse(x.dueAt)<Date.now()?tx('overdue'):'—'}</span></div>)}</div>:<p className="muted-text">{tx('calendarEmpty')}</p>}</section>
}
