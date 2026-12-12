'use client';
import {useEffect,useState} from 'react';
import {BookOpen,CheckCircle2,Plus,Trash2,LoaderCircle,Upload} from 'lucide-react';
import {api} from '../lib/api';
import {t16} from '../lib/v16';
import {t18} from '../lib/v18';
import {importTeacherQuestions} from '../lib/teacher-import';

const blank=()=>({text:'',options:['','','',''],correct:0,explanation:''});
export default function TeacherTestBuilder({classId,topics,locale,onSaved}){
 const [dueAt,setDueAt]=useState('');const [title,setTitle]=useState('');const [topic,setTopic]=useState('present-simple');
 const [questions,setQuestions]=useState(()=>Array.from({length:4},blank));
 const [saved,setSaved]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[ok,setOk]=useState('');
 const tx=k=>t16(locale,k);
 async function archive(item){if(!window.confirm(tx('archiveConfirm')))return;setBusy(true);setError('');try{await api(`/teacher/classes/${classId}/tests/${item.id}/archive`,{method:'PATCH'});setSaved(old=>old.filter(x=>x.id!==item.id));onSaved?.()}catch(e){setError(e.message)}finally{setBusy(false)}}
 useEffect(()=>{let active=true;setSaved([]);setError('');if(classId)api(`/teacher/classes/${classId}/tests`).then(data=>{if(active)setSaved(data.tests)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[classId]);
 function changeQuestion(index,patch){setQuestions(old=>old.map((q,i)=>i===index?{...q,...patch}:q))}
 function changeOption(index,which,value){setQuestions(old=>old.map((q,i)=>i===index?{...q,options:q.options.map((o,j)=>j===which?value:o)}:q))}
 async function importCsv(e){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  setError('');setOk('');
  if(file.size>65536){setError(t18(locale,'csvTooLarge'));return}
  try {
   const imported=importTeacherQuestions(await file.text());
   const hasWork=questions.some(q=>q.text.trim()||q.options.some(a=>a.trim())||q.explanation.trim());
   if(hasWork&&!window.confirm(t18(locale,'csvReplaceConfirm')))return;
   setQuestions(imported);setOk(`${t18(locale,'csvImported')}: ${imported.length}`);
  }catch(err){
   const codes={INVALID_COLUMNS:'csvInvalidColumns',INVALID_COUNT:'csvInvalidCount',INVALID_QUESTION:'csvInvalidQuestion',INVALID_OPTIONS:'csvInvalidOptions',INVALID_CORRECT:'csvInvalidCorrect',INVALID_QUOTE:'csvInvalidQuote'};
   setError(`${t18(locale,'csvError')}: ${t18(locale,codes[err.code]||'csvInvalidColumns')}`);
  }
 }
 async function submit(e){e.preventDefault();setError('');setOk('');setBusy(true);try{
  const data=await api(`/teacher/classes/${classId}/tests`,{method:'POST',body:{title,topic,questions,dueAt:dueAt?new Date(dueAt).toISOString():null}});
  setSaved(old=>[{...data.test,createdAt:new Date().toISOString()},...old]);setTitle('');setQuestions(Array.from({length:4},blank));setOk(tx('testSuccess'));onSaved?.();
 }catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="panel test-builder-panel">
  <div className="panel-title"><div><h3><BookOpen size={19}/>{tx('testBuilder')}</h3><p>{tx('testBuilderHint')}</p></div></div>
  <form onSubmit={submit} className="builder-form">
   <div className="builder-head"><label>{tx('testName')}<input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={100}/></label><label>{tx('testTopic')}<select value={topic} onChange={e=>setTopic(e.target.value)}>{topics.map(t=><option value={t.key} key={t.key}>{t.name?.[locale]||t.name?.en}</option>)}</select></label><label>{locale==='ru'?'Дедлайн':locale==='uz'?'Muddat':'Due date'}<input type="datetime-local" value={dueAt} onChange={e=>setDueAt(e.target.value)}/></label></div>
   {questions.map((q,i)=><fieldset className="builder-question" key={i}><legend>{tx('questionTitle')} {i+1}</legend>
    <label className="builder-wide">{tx('questionTitle')}<input required minLength={8} maxLength={500} value={q.text} onChange={e=>changeQuestion(i,{text:e.target.value})} placeholder={tx('questionHelp')}/></label>
    <div className="builder-options">{q.options.map((option,j)=><label key={j}>{tx('answer')} {j+1}<input required maxLength={180} value={option} onChange={e=>changeOption(i,j,e.target.value)}/></label>)}</div>
    <div className="builder-question-footer"><label>{tx('correctOption')}<select value={q.correct} onChange={e=>changeQuestion(i,{correct:Number(e.target.value)})}>{q.options.map((_,j)=><option key={j} value={j}>{j+1}</option>)}</select></label>
     <label className="builder-explanation">{tx('explanation')}<input maxLength={500} value={q.explanation} onChange={e=>changeQuestion(i,{explanation:e.target.value})}/></label>
     {questions.length>4&&<button type="button" className="button button-outline button-sm" onClick={()=>setQuestions(old=>old.filter((_,j)=>j!==i))} aria-label={tx('removeQuestion')}><Trash2 size={16}/></button>}
    </div>
   </fieldset>)}
   <div className="builder-actions"><div className="builder-file-tools"><label className="button button-outline csv-upload"><Upload size={16}/>{t18(locale,'csvImport')}<input type="file" accept=".csv,text/csv" aria-label={t18(locale,'csvImport')} disabled={busy} onChange={importCsv}/></label><a className="csv-template-link" href="/examples/test-import-template.csv" download>{t18(locale,'csvTemplate')}</a></div><button type="button" className="button button-outline" disabled={questions.length>=20||busy} onClick={()=>setQuestions(old=>[...old,blank()])}><Plus size={16}/>{tx('addQuestion')}</button>
   <button type="submit" className="button button-primary" disabled={busy}>{busy?<LoaderCircle className="spin" size={16}/>:<CheckCircle2 size={16}/>} {tx('publishTest')}</button></div>
  </form>
  {error&&<p className="error-message" role="alert">{error}</p>}{ok&&<p className="success-message">{ok}</p>}
  <h4 className="subheading">{tx('testList')}</h4>{saved.length?<div className="builder-saved">{saved.map(item=><div className="assignment-row" key={item.id}><div><strong>{item.title}</strong><small>{topics.find(t=>t.key===item.topic)?.name?.[locale]||item.topic} · {item.questionCount} {tx('questionCount')}</small></div><button type="button" className="button button-outline button-sm" disabled={busy} onClick={()=>archive(item)}><Trash2 size={15}/>{tx('archiveTest')}</button></div>)}</div>:<p className="muted-text">{tx('noTests')}</p>}
 </section>
}
