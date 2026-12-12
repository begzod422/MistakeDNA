'use client';

import {useEffect,useState} from 'react';
import {
  Activity,ArrowLeft,BarChart3,BookOpen,CheckCircle2,ClipboardCheck,
  Clock3,Lightbulb,LoaderCircle,RefreshCcw,Target,TriangleAlert,UserRound,MessageSquare,Send,Plus
} from 'lucide-react';
import {api} from '../lib/api';
import {errorInLanguage,tagInLanguage,tExtra} from '../lib/copy';
import {tV15} from '../lib/v15';
import V17Chat from './V17Chat';
import {printStudentReport} from '../lib/v17-print';
import {t17} from '../lib/v17';

const languageTag = {ru:'ru-RU',uz:'uz-UZ',en:'en-US'};
function niceDate(value,locale){
  if(!value)return '—';
  const date=new Date(value);
  if(Number.isNaN(date.valueOf()))return '—';
  return new Intl.DateTimeFormat(languageTag[locale]||'en-US',{day:'2-digit',month:'short',year:'numeric'}).format(date);
}
function Ratio({value}){
  if(value === null || value === undefined)return <span className="student-muted">—</span>;
  return <span className={value>=80?'student-positive':value<60?'student-attention':'student-neutral'}>{value}%</span>;
}
export default function TeacherStudentProfile({classId,studentId,locale,topics,onBack,onChanged}){
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  const [taskDue,setTaskDue]=useState('');const [note,setNote]=useState(''),[taskTitle,setTaskTitle]=useState(''),[taskTopic,setTaskTopic]=useState(topics?.[0]?.key||'present-simple');
  const [actionError,setActionError]=useState(''),[actionMessage,setActionMessage]=useState(''),[saving,setSaving]=useState(false);
  const tx=key=>tExtra(locale,key);
  const topicName=key=>topics.find(t=>t.key===key)?.name?.[locale] || topics.find(t=>t.key===key)?.name?.en || key;

  useEffect(()=>{
    let active=true;
    setLoading(true);setData(null);setError('');
    api(`/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`)
      .then(value=>{if(active)setData(value)})
      .catch(err=>{if(active)setError(err.message)})
      .finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[classId,studentId,refresh]);

  async function createPersonalAssignment(event){
    event.preventDefault();setSaving(true);setActionError('');setActionMessage('');
    try{
      await api(`/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/assignments`,
        {method:'POST',body:{topic:taskTopic,title:taskTitle,dueAt:taskDue?new Date(taskDue).toISOString():null}});
      setTaskTitle('');setActionMessage('personalTaskSent');setRefresh(r=>r+1);
      if(onChanged)void Promise.resolve(onChanged()).catch(()=>{});
    }catch(err){setActionError(err.message)}finally{setSaving(false)}
  }
  async function sendTeacherNote(event){
    event.preventDefault();setSaving(true);setActionError('');setActionMessage('');
    try{
      await api(`/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}/notes`,
        {method:'POST',body:{message:note}});
      setNote('');setActionMessage('noteSent');setRefresh(r=>r+1);
    }catch(err){setActionError(err.message)}finally{setSaving(false)}
  }
  const p=data?.progress;
  return <section className="student-detail" aria-label={tx('studentProfile')}>
    <div className="student-detail-toolbar"><button type="button" className="button button-outline button-sm" disabled={!data} onClick={()=>printStudentReport(data,locale)}>{t17(locale,'saveAsPDF')}</button>
      <button type="button" className="button button-outline button-sm" onClick={onBack}>
        <ArrowLeft size={16}/>{tx('backToClass')}
      </button>
      <button type="button" className="button button-outline button-sm" onClick={()=>setRefresh(n=>n+1)} disabled={loading}>
        <RefreshCcw size={16}/>{tx('refreshProgress')}
      </button>
    </div>
    {loading&&<div className="student-loading"><LoaderCircle className="spin" size={22}/>{tx('loadingProfile')}</div>}
    {error&&<div role="alert" className="error-message"><TriangleAlert size={17}/>{errorInLanguage(error,locale)}</div>}
    {data&&p&&<>
      <div className="student-detail-heading">
        <div className="student-detail-icon"><UserRound size={27}/></div>
        <div><div className="student-detail-eyebrow">{tx('studentProfile')} · {data.class.name}</div>
          <h2>{data.student.name}</h2><p>{tx('studentProfilePrivacy')}</p></div>
      </div>
      <div className="student-overview-grid">
        <div className="student-stat"><Target size={19}/><span>{tx('studentAccuracy')}</span><strong><Ratio value={p.summary.accuracy}/></strong><small>{tx('studentAccuracyInfo')}</small></div>
        <div className="student-stat"><BookOpen size={19}/><span>{tx('studentAnswers')}</span><strong>{p.summary.totalAnswers}</strong><small>{p.summary.correctAnswers} {tx('studentCorrect')}</small></div>
        <div className="student-stat"><Activity size={19}/><span>{tx('studentAttempts')}</span><strong>{p.summary.attemptsCount}</strong><small>{tx('studentAllQuizzes')}</small></div>
        <div className="student-stat"><Clock3 size={19}/><span>{tx('lastQuiz')}</span><strong className="student-date">{niceDate(p.summary.lastQuizAt,locale)}</strong><small>{tx('lastQuizNotLogin')}</small></div>
      </div>
      {p.summary.attemptsCount===0&&<div className="student-empty-notice"><BookOpen size={20}/>{tx('noStudentAttempts')}</div>}
      {!!p.recommendations.length&&<div className="student-suggestion"><Lightbulb size={20}/>
        <div><strong>{tx('studentReviewSuggested')}</strong>
          <p>{p.recommendations.slice(0,3).map(x=>topicName(x.topic)).join(' · ')}</p></div>
      </div>}
      <div className="student-detail-grid">
        <div className="panel student-topic-panel">
          <div className="panel-title"><div><h3>{tx('studentTopicResults')}</h3><p>{tx('studentAccuracyInfo')}</p></div><BarChart3 size={20}/></div>
          {p.topics.map(topic=><div className="student-topic-row" key={topic.key}>
            <div className="student-topic-top"><span>{topicName(topic.key)}</span><span><Ratio value={topic.accuracy}/><small> · {topic.total} {tx('studentAnswersShort')}</small></span></div>
            <div className="student-progress-track"><div className="student-progress-fill" style={{width:`${topic.accuracy??0}%`}}/></div>
          </div>)}
        </div>
        <div className="panel student-pattern-panel">
          <div className="panel-title"><div><h3>{tx('studentPatterns')}</h3><p>{tx('studentPatternsNote')}</p></div><Target size={20}/></div>
          {p.patterns.length?p.patterns.map((x,i)=><div className="student-pattern-row" key={`${x.topic}-${x.tag}-${i}`}>
            <div><strong>{tagInLanguage(locale,x.tag)}</strong><small>{topicName(x.topic)}</small></div>
            <span className="student-pattern-count">{x.count}×</span>
          </div>):<p className="student-muted">{tx('noPatternsForStudent')}</p>}
        </div>
        <div className="panel student-attempt-panel">
          <div className="panel-title"><div><h3>{tx('recentStudentTests')}</h3><p>{tx('lastTenTests')}</p></div><BookOpen size={20}/></div>
          {p.timeline.length>=2&&<div className="student-trend" role="img" aria-label={tx('studentTrend')}>
            <span className="student-trend-title">{tx('studentTrend')}</span>
            <div className="student-trend-bars">{p.timeline.map((x,i)=><div key={`${x.date}-${i}`} className="student-trend-column" title={`${niceDate(x.date,locale)} · ${x.percent}%`}>
              <div className="student-trend-bar" style={{height:`${Math.max(3,x.percent)}%`}}/>
              <small>{x.percent}%</small>
            </div>)}</div>
          </div>}
          {p.recentAttempts.length?p.recentAttempts.map(x=><div className="student-test-row" key={x.id}>
            <div><strong>{x.topic==='all'?tx('allStudentTopics'):topicName(x.topic)}</strong><small>{niceDate(x.date,locale)}</small></div>
            <span>{x.score}/{x.total} · <Ratio value={x.total?Math.round(100*x.score/x.total):null}/></span>
          </div>):<p className="student-muted">{tx('noStudentAttempts')}</p>}
        </div>
        <div className="panel student-assignment-panel">
          <div className="panel-title"><div><h3>{tx('studentAssignments')}</h3><p>{data.class.name}</p></div><ClipboardCheck size={20}/></div>
          {p.assignments.length?p.assignments.map(a=><div className="student-assignment-row" key={a.id}>
            <div><strong>{a.title}</strong><small>{topicName(a.topic)}</small></div>
            <div className={`student-assignment-status ${a.completed?'done':'pending'}`}>
              {a.completed?<CheckCircle2 size={15}/>:<Clock3 size={15}/>}
              <span>{a.completed?`${tx('assignmentDone')} · ${a.score}/${a.total}`:tx('assignmentPending')}</span>
            </div>
          </div>):<p className="student-muted">{tx('noAssignmentsForStudent')}</p>}
        </div>
      </div>
      <div className="student-detail-grid teacher-actions">
        <div className="panel teacher-action-panel">
          <div className="panel-title"><div><h3><Plus size={19}/>{tV15(locale,'personalTask')}</h3><p>{tV15(locale,'personalTaskHint')}</p></div><BookOpen size={20}/></div>
          <form className="stacked-form" onSubmit={createPersonalAssignment}>
            <label>{tx('assignmentTitle')}<input maxLength={80} placeholder={tV15(locale,'personalTask')} value={taskTitle} onChange={e=>setTaskTitle(e.target.value)}/></label>
            <label>{t17(locale,'dueDate')}<input type="datetime-local" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/></label><label>{tx('topic')}<select required value={taskTopic} onChange={e=>setTaskTopic(e.target.value)}>{topics.map(topic=><option key={topic.key} value={topic.key}>{topic.name?.[locale]||topic.name?.en}</option>)}</select></label>
            <button className="button button-primary" disabled={saving} type="submit"><Send size={16}/>{tV15(locale,'sendPersonalTask')}</button>
          </form>
        </div>
        <div className="panel teacher-action-panel">
          <div className="panel-title"><div><h3><MessageSquare size={19}/>{tV15(locale,'teacherNotes')}</h3><p>{tV15(locale,'teacherNotesHint')}</p></div></div>
          <form className="stacked-form" onSubmit={sendTeacherNote}>
            <label>{tV15(locale,'teacherNoteSmall')}<textarea minLength={3} maxLength={600} required rows={4} value={note} onChange={e=>setNote(e.target.value)} placeholder={tV15(locale,'notePlaceholder')}/></label>
            <span className="student-muted">{note.length} / 600</span>
            <button className="button button-primary" disabled={saving||note.trim().length<3} type="submit"><Send size={16}/>{tV15(locale,'sendNote')}</button>
          </form>
          <div className="teacher-note-history">{data.notes?.length?data.notes.map(n=><article className="teacher-note" key={n.id}><div className="teacher-note-heading"><MessageSquare size={14}/><time dateTime={n.createdAt}>{niceDate(n.createdAt,locale)}</time></div><p>{n.message}</p></article>):<p className="student-muted">{tV15(locale,'noTeacherNotes')}</p>}</div>
        </div>
      </div>
      {actionError&&<div className="error-message" role="alert">{errorInLanguage(actionError,locale)}</div>}
      {actionMessage&&<p className="success-message">{tV15(locale,actionMessage)}</p>}
      <p className="student-privacy-footer">{tx('studentProfileDisclosure')}</p>
    </>}
    {data&&<V17Chat classId={classId} studentId={studentId} locale={locale}/>}
  </section>;
}
