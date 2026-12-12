'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,BookOpen,CheckCircle2,ClipboardList,GraduationCap,MessageSquare,RefreshCw,Sparkles} from 'lucide-react';
import {api} from '../lib/api';
import {tV15} from '../lib/v15';
import {errorInLanguage} from '../lib/copy';

export default function StudentUpdates({locale,topics,compact=false}){
 const [updates,setUpdates]=useState(null),[error,setError]=useState('');
 const tx=key=>tV15(locale,key);
 useEffect(()=>{
  let alive=true;
  api('/classes/my').then(result=>{if(alive)setUpdates(result)}).catch(e=>{if(alive)setError(e.message)});
  return()=>{alive=false};
 },[]);
 const pending=updates?.assignments?.filter(a=>!a.completed)||[];
 const labelTopic=key=>topics?.find(t=>t.key===key)?.name?.[locale]||key;
 const formattedDate=value=>{try{return new Date(value).toLocaleDateString(locale==='uz'?'uz-UZ':locale==='en'?'en-US':'ru-RU')}catch{return ''}};
 return <section className={`panel student-updates ${compact?'updates-compact':''}`}>
   <div className="panel-title"><div><h3><GraduationCap size={19}/>{tx('studentUpdates')}</h3><p>{tx('studentUpdatesDesc')}</p></div><MessageSquare size={19}/></div>
   {error&&<p className="error-message" role="alert">{errorInLanguage(error,locale)}</p>}
   {!updates&&!error&&<p className="student-muted">...</p>}
   {updates&&<div className="student-updates-content">
     <div className="updates-section-title"><ClipboardList size={17}/>{tx('newAssignments')}<span className="updates-count">{pending.length}</span></div>
     {pending.length?pending.slice(0,compact?3:12).map(item=><div className="student-update-item" key={item.id}>
       <div className="update-item-icon"><BookOpen size={18}/></div>
       <div className="update-item-content"><strong>{item.title}</strong><small>{labelTopic(item.topic)} · {tx(item.studentId?'individualTaskLabel':'classTaskLabel')}</small></div>
       <Link aria-label={item.title} href={`/app/practice?topic=${encodeURIComponent(item.topic)}&assignment=${encodeURIComponent(item.id)}`} className="button button-outline button-sm"><ArrowRight size={17}/></Link>
     </div>):<p className="student-muted"><CheckCircle2 size={16}/>{tx('allDone')}</p>}
     {updates.notes?.length>0&&<>
       <div className="updates-section-title"><MessageSquare size={17}/>{tx('latestNotes')}</div>
       {updates.notes.slice(0,compact?2:10).map(note=><article className="teacher-note" key={note.id}>
         <div className="teacher-note-heading"><span><Sparkles size={15}/>{note.teacherName||tx('teacherNoteSmall')} · {note.className}</span><time dateTime={note.createdAt}>{formattedDate(note.createdAt)}</time></div>
         <p>{note.message}</p>
       </article>)}
     </>}
     {!compact&&updates.notes?.length===0&&<p className="student-muted">{tx('noTeacherNotes')}</p>}
     {compact&&<Link className="panel-footer-link" href="/app/plan">{tx('viewAllAssignments')} <ArrowRight size={16}/></Link>}
   </div>}
 </section>;
}
