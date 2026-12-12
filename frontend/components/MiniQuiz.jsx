'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowRight,CheckCircle2,RotateCcw} from 'lucide-react';
import {t18} from '../lib/v18';
const examples=[
 {question:'She ___ to school every day.',options:['go','goes','going','gone'],correct:1,why:{ru:'С she в Present Simple добавляется -s: goes.',uz:'Present Simple da she bilan fe’lga -s qo‘shiladi: goes.',en:'Present Simple takes -s with she: goes.'}},
 {question:'I have lived here ___ 2020.',options:['for','during','since','at'],correct:2,why:{ru:'Since используется с точкой отсчёта: since 2020.',uz:'Since boshlanish vaqtini bildiradi: since 2020.',en:'Since introduces a starting point: since 2020.'}},
 {question:'If I ___ more time, I would read more.',options:['have','will have','had','having'],correct:2,why:{ru:'Во втором условном предложении используется Past Simple: had.',uz:'Ikkinchi shart gapda Past Simple ishlatiladi: had.',en:'The second conditional uses past simple in the if-clause: had.'}}
];
export default function MiniQuiz({locale='ru'}){
 const tx=k=>t18(locale,k),[answers,setAnswers]=useState({}),[result,setResult]=useState(false);
 const count=examples.filter((x,i)=>answers[i]===x.correct).length;
 const complete=examples.every((_,i)=>Number.isInteger(answers[i]));
 function reset(){setResult(false);setAnswers({})}
 return <section className="section container mini-section" id="try" aria-labelledby="mini-heading">
  <div className="mini-intro"><span className="section-label">{tx('miniLabel')}</span><h2 id="mini-heading">{tx('miniTitle')}</h2><p>{tx('miniSub')}</p></div>
  <div className="mini-quiz-grid">{examples.map((q,i)=><fieldset key={i} className="mini-question"><legend><span>{tx('miniQuestion')} {i+1}/3</span><strong>{q.question}</strong></legend>
   <div className="mini-answer-list">{q.options.map((opt,j)=><label key={j} className={`mini-answer ${answers[i]===j?'chosen':''} ${result&&j===q.correct?'mini-correct':''} ${result&&answers[i]===j&&j!==q.correct?'mini-incorrect':''}`}>
    <input type="radio" name={'mini-q-'+i} checked={answers[i]===j} disabled={result} onChange={()=>setAnswers(old=>({...old,[i]:j}))}/><span>{opt}</span></label>)}</div>
   {result&&<div className="mini-feedback"><p className="mini-feedback-answer"><strong>{tx('miniRight')}:</strong> {q.options[q.correct]}</p><p className="mini-reason"><CheckCircle2 size={16}/>{q.why[locale]||q.why.ru}</p></div>}</fieldset>)}</div>
  <div className="mini-bottom" aria-live="polite"><div>{result?<><strong>{tx('miniScore')}: {count}/3 ({Math.round(count/3*100)}%)</strong><p>{tx(count===3?'miniGreat':'miniPracticeTip')}</p><small>{tx('miniNote')}</small></>:<><strong>{complete?tx('miniCheck'):tx('miniReady')}</strong><p>{tx('miniNote')}</p></>}</div>
   {!result?<button className="button button-primary" type="button" disabled={!complete} onClick={()=>setResult(true)}>{tx('miniCheck')} <ArrowRight size={17}/></button>:<div className="mini-buttons"><button type="button" className="button button-outline" onClick={reset}><RotateCcw size={17}/>{tx('miniRetry')}</button><Link className="button button-primary" href="/register">{tx('miniCta')}<ArrowRight size={17}/></Link></div>}</div>
 </section>;
}
export const miniQuizCount=examples.length;
