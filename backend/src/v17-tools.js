// Pure v1.7 domain helpers; deliberately independent of API and persistence.
export const nowISO = () => new Date().toISOString();
export function publicQuestions(questions){return questions.map(({id,topic,text,options,difficulty})=>({id,topic,text,options,difficulty}));}
export function validateDueAt(value, now=Date.now()){
  if(value===null || value===undefined || value==='') return {value:null};
  if(typeof value!=='string')return {error:'Invalid due date'};
  const ms=Date.parse(value);
  if(!Number.isFinite(ms)||ms<now+60000||ms>now+365*86400000)return {error:'Due date must be within the next year'};
  return {value:new Date(ms).toISOString()};
}
export function canAccessConversation(klass,teacher,student,actor){
  return !!(klass && teacher && student && klass.teacherId===teacher.id && student.role==='student' && student.classIds?.includes(klass.id) && (actor.id===teacher.id || actor.id===student.id));
}
export function validateMessage(value){return typeof value==='string'&&value.trim().length>=2&&value.trim().length<=800?value.trim():null;}
export function gradeQuestionSet(questions,answers,{allowPartial=false}={}){
  if(!Array.isArray(answers))return {error:'Answers must be an array'};
  const byId=new Map(questions.map(q=>[q.id,q]));
  const unique=new Set();
  for(const a of answers){
    if(!a||typeof a.questionId!=='string'||!byId.has(a.questionId)||unique.has(a.questionId)||!Number.isInteger(a.selected)||a.selected<0||a.selected>3)return {error:'Invalid or duplicate answers'};
    unique.add(a.questionId);
  }
  if(!allowPartial&&unique.size!==questions.length)return {error:'Answer every question'};
  const selected=new Map(answers.map(a=>[a.questionId,a.selected]));
  const results=questions.map(q=>{
    const choice=selected.has(q.id)?selected.get(q.id):-1;
    return {questionId:q.id,topic:q.topic,text:q.text,options:q.options,selected:choice,correct:q.correct,isCorrect:choice===q.correct,tag:choice===q.correct?null:q.tag||'other',explanation:q.explanation||{en:'Review the answer.'}};
  });
  return {results,score:results.filter(x=>x.isCorrect).length,total:questions.length};
}
export function pickAdaptiveQuestions(bank,attempts,topic='all',limit=12){
  const seen=attempts.flatMap(a=>a.results||[]).filter(x=>topic==='all'||x.topic===topic).slice(-40);
  const accuracy=seen.length?seen.filter(x=>x.isCorrect).length/seen.length:null;
  const preferred=seen.length>=8&&accuracy>=.75?'intermediate':'beginner';
  const selected=bank.filter(q=>topic==='all'||q.topic===topic);
  const random=xs=>[...xs].sort(()=>Math.random()-.5);
  const primary=random(selected.filter(q=>q.difficulty===preferred));
  const rest=random(selected.filter(q=>q.difficulty!==preferred));
  return {difficulty:preferred,questions:[...primary,...rest].slice(0,limit)};
}
export function comparePeriods(attempts,days=7,now=Date.now()){
  const period=Number(days)===30?30:7;
  const cutoff=now-period*86400000, previous=cutoff-period*86400000;
  const count=xs=>{
    const results=xs.flatMap(a=>a.results||[]);
    return {tests:xs.length,answers:results.length,correct:results.filter(r=>r.isCorrect).length,accuracy:results.length?Math.round(results.filter(r=>r.isCorrect).length/results.length*100):null};
  };
  const current=count(attempts.filter(a=>Date.parse(a.createdAt)>=cutoff&&Date.parse(a.createdAt)<=now));
  const prior=count(attempts.filter(a=>Date.parse(a.createdAt)>=previous&&Date.parse(a.createdAt)<cutoff));
  const delta=current.accuracy===null||prior.accuracy===null?null:current.accuracy-prior.accuracy;
  return {days:period,current,previous:prior,delta,comparable:current.answers>=4&&prior.answers>=4};
}
export function liveStats(session,students,attempts){
  const done=attempts.filter(a=>a.liveSessionId===session.id&&students.some(s=>s.id===a.userId));
  const avg=done.length?Math.round(done.reduce((s,a)=>s+(100*a.score/a.total),0)/done.length):null;
  return {session:{id:session.id,code:session.code,topic:session.topic,status:session.status,expiresAt:session.expiresAt},students:students.length,submitted:done.length,average:avg};
}
