'use client';
import {useEffect,useState} from 'react';
import {api} from '../lib/api';
import {t17} from '../lib/v17';
import V17ReportQuestion from './V17ReportQuestion';
import {readExamDraft,saveExamDraft,clearExamDraft} from '../lib/exam-draft';
import {t18} from '../lib/v18';
const timeLeft=iso=>Math.max(0,Math.ceil((Date.parse(iso)-Date.now())/1000));
const mmss=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
export default function V17Exam({locale,topics}){
 const [topic,setTopic]=useState('all'),[session,setSession]=useState(null),[questions,setQuestions]=useState([]),[answers,setAnswers]=useState({}),[seconds,setSeconds]=useState(720),[attempt,setAttempt]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[autoSubmitted,setAutoSubmitted]=useState(false);
 const tx=k=>t17(locale,k);
 useEffect(()=>{let active=true;api('/exams/active').then(x=>{if(active&&x.session){setSession(x.session);setQuestions(x.questions);setAnswers(readExamDraft(window.sessionStorage,x.session.id,x.questions,x.session.expiresAt));setSeconds(timeLeft(x.session.expiresAt))}}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(!session||attempt)return;setSeconds(timeLeft(session.expiresAt));const id=setInterval(()=>setSeconds(timeLeft(session.expiresAt)),1000);return()=>clearInterval(id)},[session,attempt]);
 useEffect(()=>{if(session&&!attempt&&!busy&&!autoSubmitted&&seconds===0){setAutoSubmitted(true);void submit();}},[seconds,session,attempt,busy]);
 async function start(){setBusy(true);setError('');try{const x=await api('/exams/start',{method:'POST',body:{topic}});setAutoSubmitted(false);setSession(x.session);setQuestions(x.questions);setAnswers({});clearExamDraft(window.sessionStorage,x.session.id);setAttempt(null);setSeconds(timeLeft(x.session.expiresAt))}catch(e){setError(e.message)}finally{setBusy(false)}}
 async function submit(){if(!session||busy)return;setBusy(true);setError('');try{const x=await api(`/exams/${session.id}/submit`,{method:'POST',body:{answers:questions.filter(q=>answers[q.id]!==undefined).map(q=>({questionId:q.id,selected:answers[q.id]}))}});setAttempt(x.attempt);clearExamDraft(window.sessionStorage,session.id)}catch(e){setError(e.message)}finally{setBusy(false)}}
 function chooseAnswer(id,index){const next={...answers,[id]:index};setAnswers(next);if(session)saveExamDraft(window.sessionStorage,session.id,next)}
 const accuracy=attempt?Math.round(100*attempt.score/attempt.total):null;
 return <section className="panel v17-panel"><div className="panel-title"><div><h3>{tx('exam')}</h3><p>{tx('examHint')}</p></div></div>{error&&<p className="error-message" role="alert">{error}</p>}
 {!session?<div className="v17-form"><label>{tx('questions')}<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="all">{tx('all')}</option>{topics.map(x=><option key={x.key} value={x.key}>{x.name?.[locale]||x.name?.en}</option>)}</select></label><button className="button button-primary" disabled={busy} onClick={start}>{tx('startExam')}</button></div>:attempt?<div className="v17-result"><h3>{tx('examDone')} · {attempt.score}/{attempt.total} ({accuracy}%)</h3><p>{tx('examHint')}</p><div className="v17-exam-review">{attempt.results.filter(r=>!r.isCorrect).map(r=><article className="v17-review-row" key={r.questionId}><b>{r.text}</b><p>{locale==='ru'?'Ваш ответ':locale==='uz'?'Javobingiz':'Your answer'}: {r.selected<0?'—':r.options[r.selected]}</p><p>{locale==='ru'?'Верно':locale==='uz'?'To‘g‘risi':'Correct'}: <strong>{r.options[r.correct]}</strong></p><small>{r.explanation?.[locale]||r.explanation?.en}</small><V17ReportQuestion attemptId={attempt.id} questionId={r.questionId} locale={locale}/></article>)}</div><button className="button button-outline" onClick={()=>{setSession(null);setAttempt(null)}}>{tx('tryAgain')}</button></div>:<div><div className="v17-timer">{tx('timeLeft')}: <strong aria-live="off">{mmss(seconds)}</strong></div><p className="v17-draft-notice">{t18(locale,'examDraftSaved')}</p><div className="v17-questions">{questions.map((q,index)=><fieldset className="v17-question" key={q.id}><legend>{index+1}. {q.text}</legend>{q.options.map((a,i)=><label className="v17-answer" key={i}><input type="radio" name={`exam-${q.id}`} checked={answers[q.id]===i} onChange={()=>chooseAnswer(q.id,i)}/><span>{a}</span></label>)}</fieldset>)}</div><button className="button button-primary" disabled={busy} onClick={submit}>{tx('submitExam')} ({Object.keys(answers).length}/{questions.length})</button></div>}
 </section>
}
