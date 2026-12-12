import {topicDefinitions} from './questions.js';

export function analyze(attempts = []) {
  const chronological = [...attempts].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
  const recent = chronological.slice(-80);
  const perTopic = new Map(topicDefinitions.map(t=>[t.key,{key:t.key,total:0,correct:0,wrong:0}]));
  const patterns = new Map();
  let answers=0, correct=0;
  for(const a of recent){
    for(const r of a.results || []) {
      const t=perTopic.get(r.topic);
      if(!t) continue;
      t.total++; answers++;
      if(r.isCorrect){t.correct++;correct++;} else {
        t.wrong++;
        const k=r.tag || 'other';
        const prev=patterns.get(k) || {tag:k,topic:r.topic,count:0,lastSeen:null,examples:[]};
        prev.count++;prev.lastSeen=a.createdAt;
        if(prev.examples.length<2) prev.examples.push({text:r.text,chosen:r.options?.[r.selected]??'',expected:r.options?.[r.correct]??''});
        patterns.set(k,prev);
      }
    }
  }
  const topics=[...perTopic.values()].map(t=>({...t,accuracy:t.total?Math.round(t.correct/t.total*100):null,
    status:t.total<4?'insufficient':t.correct/t.total>=0.8?'strong':t.correct/t.total>=0.6?'improving':'practice'}));
  const weak=topics.filter(t=>t.total>=4 && t.accuracy<80).sort((a,b)=>a.accuracy-b.accuracy);
  const untested=topics.filter(t=>t.total<4);
  const recommendations=[...weak,...untested].slice(0,4).map(t=>({topic:t.key,reason:t.total<4?'collect-data':'practice',accuracy:t.accuracy,total:t.total}));
  // Compare distinct attempts on the same topic, not two answers in one quiz.
  const comparisons=topicDefinitions.map(t=>{
    const runs=chronological.map(a=>({date:a.createdAt,results:(a.results||[]).filter(r=>r.topic===t.key)})).filter(a=>a.results.length>=4);
    if(runs.length<2)return null;
    const pct=run=>Math.round(run.results.filter(r=>r.isCorrect).length/run.results.length*100);
    const first=pct(runs[0]),last=pct(runs[runs.length-1]);
    return {topic:t.key,first,last,delta:last-first,firstDate:runs[0].date,lastDate:runs[runs.length-1].date};
  }).filter(Boolean);

  return {
    totalAnswers:answers,correctAnswers:correct,accuracy:answers?Math.round(correct/answers*100):null,
    attemptsCount:chronological.length,topics,comparisons,
    patterns:[...patterns.values()].sort((a,b)=>b.count-a.count),recommendations,
    timeline:chronological.slice(-12).map(a=>({date:a.createdAt,score:a.score,total:a.total,percent:a.total?Math.round(a.score/a.total*100):0})),
    recentAttempts:chronological.slice(-8).reverse().map(a=>({id:a.id,date:a.createdAt,score:a.score,total:a.total,topic:a.topic,assignmentId:a.assignmentId||null})),
    note:'Percentages describe observed answers, not a medical or psychological diagnosis.'
  };
}
export function summarizeClass(users,attempts,assignments=[]) {
  const students=users.map(u=>({id:u.id,name:u.name,...(()=>{
    const x=analyze(attempts.filter(a=>a.userId===u.id));
    return {accuracy:x.accuracy,totalAnswers:x.totalAnswers,attemptsCount:x.attemptsCount};
  })()}));
  const studentHeatmap=users.map(u=>{
    const x=analyze(attempts.filter(a=>a.userId===u.id));
    return {id:u.id,name:u.name,topics:x.topics.map(t=>({key:t.key,total:t.total,accuracy:t.accuracy,status:t.status}))};
  });
  const topicHeatmap=topicDefinitions.map(t=>{
    let total=0,correct=0;
    for(const a of attempts)for(const r of a.results||[]){if(r.topic===t.key){total++;if(r.isCorrect)correct++;}}
    return {key:t.key,total,correct,accuracy:total?Math.round(correct/total*100):null};
  });
  return {students,studentHeatmap,topicHeatmap,assignments:assignments.map(a=>({id:a.id,topic:a.topic,title:a.title,createdAt:a.createdAt,dueAt:a.dueAt||null,
    completedBy:students.filter(s=>(!a.studentId||a.studentId===s.id)&&attempts.some(t=>t.userId===s.id&&t.assignmentId===a.id)).length,
    assignedTo:a.studentId||null,eligibleStudents:a.studentId?students.filter(s=>s.id===a.studentId).length:students.length})),
    totals:{students:students.length,attempts:students.reduce((n,s)=>n+s.attemptsCount,0)}};
}
