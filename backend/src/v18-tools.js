// Pure scoring and activity helpers. All dates use Asia/Tashkent (UTC+5).
export const LEVELS=['A1','A2','B1','B2','C1','C2'];
const questionData={
 A1:[
  ['I ___ a student.',['are','am','is','be'],1],
  ['She ___ 16 years old.',['are','is','am','be'],1],
  ['They ___ football on Sundays.',['plays','playing','play','played'],2],
  ['___ is your name?',['Where','What','Who','When'],1]
 ],A2:[
  ['We ___ to the cinema yesterday.',['went','go','gone','going'],0],
  ['I have lived here ___ 2020.',['for','since','at','during'],1],
  ['My sister is ___ than me.',['tallest','more tall','taller','tall'],2],
  ["There isn't ___ milk left.",['many','a','some','any'],3]
 ],B1:[
  ['If I ___ time tomorrow, I will call you.',['have','had','will have','having'],0],
  ['She ___ when the phone rang.',['studies','has studied','was studying','is study'],2],
  ["It's the ___ book I have ever read.",['better','good','most good','best'],3],
  ['I wish I ___ more free time.',['have','had','will have','having'],1]
 ],B2:[
  ['Had I known earlier, I ___ you.',['will tell','told','would have told','would tell'],2],
  ['She suggested ___ the meeting.',['postponing','postpone','to postpone','postponed'],0],
  ['Despite ___ tired, he continued working.',['be','being','been','was'],1],
  ['Not only ___ he arrive late, but he forgot his notes.',['does','has','was','did'],3]
 ],C1:[
  ['Hardly ___ begun when the power went out.',['the lecture had','has the lecture','had the lecture','the lecture has'],2],
  ['It is essential that she ___ present.',['is','be','was','being'],1],
  ['The report, ___ findings were disputed, was revised.',['which','who','that','whose'],3],
  ['He denied ___ any confidential information.',['having disclosed','to disclose','disclose','have disclosed'],0]
 ],C2:[
  ['Were it not ___ your help, we would have failed.',['at','with','for','on'],2],
  ['So intricate ___ the argument that few could follow it.',['was','it was','is it','does'],0],
  ['Little ___ how important the decision would become.',['they realise','did they realise','they had realised','do they realised'],1],
  ['No sooner had the show begun ___ the lights went out.',['that','when','then','than'],3]
 ]
};
export const placementBank=LEVELS.flatMap(l=>questionData[l].map(([text,options,correct],i)=>({id:`placement_${l}_${i+1}`,level:l,text,options,correct})));
export const publicPlacement=()=>placementBank.map(({id,level,text,options})=>({id,level,text,options}));
export function gradePlacement(answers){
 if(!Array.isArray(answers)||answers.length!==placementBank.length)return null;
 const supplied=new Map();
 for(const a of answers){if(typeof a?.id!=='string'||!Number.isInteger(a.selected)||a.selected<0||a.selected>3||supplied.has(a.id))return null;supplied.set(a.id,a.selected)}
 if(placementBank.some(q=>!supplied.has(q.id)))return null;
 const levels=LEVELS.map(level=>{const questions=placementBank.filter(q=>q.level===level);return {level,total:questions.length,correct:questions.filter(q=>supplied.get(q.id)===q.correct).length}});
 let estimated='A1';
 for(const row of levels){if(row.correct>=3)estimated=row.level;else break}
 return {estimatedLevel:estimated,levels,score:levels.reduce((sum,row)=>sum+row.correct,0),total:placementBank.length};
}
export function dayKey(value){
 const date=new Date(value);if(Number.isNaN(date.getTime()))return null;
 // Uzbekistan has UTC+05:00 all year, including 2026.
 return new Date(date.getTime()+5*3600000).toISOString().slice(0,10);
}
export function studyActivity(attempts=[],target=10,now=new Date()){
 const today=dayKey(now),dateCounts=new Map();
 for(const a of attempts){const day=dayKey(a.createdAt);if(!day||!Array.isArray(a.results))continue;dateCounts.set(day,(dateCounts.get(day)||0)+a.results.length)}
 const yesterday=dayKey(new Date(new Date(now).getTime()-86400000));
 let cursor=dateCounts.has(today)?today:yesterday,streak=0;
 while(cursor&&dateCounts.has(cursor)){
  streak++;
  cursor=dayKey(new Date(Date.parse(cursor+'T00:00:00Z')-86400000));
 }
 return {today,todayAnswers:dateCounts.get(today)||0,target,streak,daysActive:dateCounts.size};
}
export function dueForStudent(user,assignments,attempts,reviewSchedules,now=Date.now()){
 const completed=new Set(attempts.filter(a=>a.userId===user.id&&a.assignmentId).map(a=>a.assignmentId));
 const upcoming=assignments.filter(a=>!a.archived&&user.classIds?.includes(a.classId)&&(!a.studentId||a.studentId===user.id)&&a.dueAt&&Date.parse(a.dueAt)<=now+24*3600000&&Date.parse(a.dueAt)>=now-2*86400000&&!completed.has(a.id));
 const dueReviews=reviewSchedules.filter(r=>r.userId===user.id&&Date.parse(r.dueAt)<=now);
 return {upcoming,dueReviews};
}
