'use client';
import {useEffect,useState} from 'react';
import {Target,ArrowRight,RotateCcw} from 'lucide-react';
import {api} from '../lib/api';
import {t18} from '../lib/v18';
import {errorInLanguage} from '../lib/copy';
export default function PlacementCheck({locale}){
 const tx=k=>t18(locale,k),[data,setData]=useState(null),[active,setActive]=useState(false),[answers,setAnswers]=useState({}),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let alive=true;api('/placement').then(x=>{if(alive)setData(x)}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false}},[]);
 async function submit(){if(Object.keys(answers).length!==data.questions.length){setError(tx('placementRequired'));return}setError('');setBusy(true);try{const body={answers:data.questions.map(q=>({id:q.id,selected:answers[q.id]}))};const r=await api('/placement/submit',{method:'POST',body});setResult(r.result);setActive(false);setData(old=>({...old,latest:r.result}))}catch(e){setError(e.message)}finally{setBusy(false)}}
 const info=result||data?.latest;
 return <section className="panel placement-panel" id="placement"><div className="panel-title"><div><h3><Target size={19}/>{tx('placement')}</h3><p>{tx('placementDesc')}</p></div></div>
 {error&&<p role="alert" className="error-message">{errorInLanguage(error,locale)}</p>}
 {!active&&<><p className="muted-text">{tx('placementCaution')}</p>{info&&<div className="placement-summary"><div><span>{tx('placementResult')}</span><strong>{info.estimatedLevel}</strong><small>{info.score}/{info.total}</small></div><div className="placement-results">{info.levels.map(l=><span key={l.level}>{l.level}: {l.correct}/{l.total}</span>)}</div></div>}
 <button type="button" className="button button-outline" disabled={!data} onClick={()=>{setAnswers({});setResult(null);setError('');setActive(true)}}><Target size={17}/>{tx('startPlacement')}</button></>}
 {active&&data&&<><div className="placement-list">{data.questions.map((q,i)=><fieldset key={q.id} className="mini-question"><legend><span>{q.level} · {tx('placementProgress')} {i+1}/24</span><strong>{q.text}</strong></legend><div className="mini-answer-list">{q.options.map((option,j)=><label key={j} className={`mini-answer ${answers[q.id]===j?'chosen':''}`}><input type="radio" name={q.id} checked={answers[q.id]===j} onChange={()=>setAnswers(old=>({...old,[q.id]:j}))}/><span>{option}</span></label>)}</div></fieldset>)}</div><div className="placement-actions"><span>{Object.keys(answers).length} / 24</span><button type="button" disabled={busy||Object.keys(answers).length!==24} className="button button-primary" onClick={submit}>{tx('placementSubmit')} <ArrowRight size={17}/></button><button type="button" className="button button-outline" onClick={()=>setActive(false)}><RotateCcw size={16}/></button></div></>}
 </section>;
}
