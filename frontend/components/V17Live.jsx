'use client';
import {useEffect,useState} from 'react';
import {api} from '../lib/api';
import {t17} from '../lib/v17';
export function LiveTeacher({classId,locale,topics}){
 const [topic,setTopic]=useState('all'),[sessions,setSessions]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const tx=k=>t17(locale,k);
 async function load(){if(!classId)return;try{const x=await api(`/teacher/classes/${classId}/live`);setSessions(x.sessions)}catch(e){setError(e.message)}}
 useEffect(()=>{setSessions([]);load();const timer=setInterval(load,6000);return()=>clearInterval(timer)},[classId]);
 async function create(){setBusy(true);setError('');try{await api(`/teacher/classes/${classId}/live`,{method:'POST',body:{topic}});await load()}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function end(id){setBusy(true);try{await api(`/teacher/classes/${classId}/live/${id}/end`,{method:'POST'});await load()}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('live')}</h3><p>{tx('liveHint')}</p></div></div>{error&&<div className="error-message">{error}</div>}
 <div className="v17-form"><label>{tx('questions')}<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">{tx('all')}</option>{topics.map(x=><option key={x.key} value={x.key}>{x.name?.[locale]||x.name?.en}</option>)}</select></label><button className="button button-primary" disabled={!classId||busy} onClick={create}>{tx('createLive')}</button></div>
 {sessions.length?sessions.map(s=><div key={s.session.id} className="v17-live-row"><div><b>{tx('liveCode')}: {s.session.code}</b><p>{tx('status')}: {s.session.status==='open'?(locale==='ru'?'Активно':locale==='uz'?'Faol':'Active'):tx('liveEnded')} · {tx('livePending')}: {s.submitted}/{s.students} · {tx('liveAverage')}: {s.average===null?'—':`${s.average}%`}</p></div>{s.session.status==='open'&&<button className="button button-outline button-sm" disabled={busy} onClick={()=>end(s.session.id)}>{tx('endLive')}</button>}</div>):<p className="muted-text">{tx('liveEmpty')}</p>}
 <button className="button button-outline button-sm" onClick={load}>{tx('liveRefresh')}</button></section>;
}
export function LiveStudent({locale}){
 const [code,setCode]=useState(''),[session,setSession]=useState(null),[questions,setQuestions]=useState([]),[answers,setAnswers]=useState({}),[attempt,setAttempt]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const tx=k=>t17(locale,k);
 async function join(){setBusy(true);setError('');try{const x=await api(`/live/${encodeURIComponent(code.trim().toUpperCase())}`);setSession(x.session);setQuestions(x.questions);setAnswers({});setAttempt(null)}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function submit(){if(Object.keys(answers).length!==questions.length){setError(tx('answerAll'));return}setBusy(true);setError('');try{const x=await api(`/live/${session.code}/submit`,{method:'POST',body:{answers:questions.map(q=>({questionId:q.id,selected:answers[q.id]}))}});setAttempt(x.attempt)}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('live')}</h3><p>{tx('noLive')}</p></div></div>{error&&<p role="alert" className="error-message">{error}</p>}{!session?<div className="v17-form"><label>{tx('liveCode')}<input value={code} minLength={8} maxLength={8} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="A1B2C3D4"/></label><button className="button button-primary" disabled={busy||code.trim().length!==8} onClick={join}>{tx('joinLive')}</button></div>:attempt?<div className="v17-result"><b>{tx('completed')}: {attempt.score}/{attempt.total}</b><button className="button button-outline button-sm" onClick={()=>{setSession(null);setCode('')}}>{tx('tryAgain')}</button></div>:<div className="v17-questions">{questions.map((q,index)=><fieldset className="v17-question" key={q.id}><legend>{index+1}. {q.text}</legend>{q.options.map((a,i)=><label className="v17-answer" key={i}><input type="radio" name={`live-${q.id}`} checked={answers[q.id]===i} onChange={()=>setAnswers(old=>({...old,[q.id]:i}))}/>{a}</label>)}</fieldset>)}<button className="button button-primary" disabled={busy} onClick={submit}>{tx('submitExam')}</button></div>}</section>
}
