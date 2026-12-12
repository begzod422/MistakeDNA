// MistakeDNA 1.9 — pure domain helpers, no secrets and no mutations.
export const LANGS=['ru','uz','en'];
export const confValues=['sure','unsure','guess'];
const date=x=>new Date(x||0).getTime()||0;
export const cleanText=(s,min=1,max=2000)=>typeof s==='string'&&s.trim().length>=min&&s.trim().length<=max?s.trim():null;
export function errorPassport(attempts,language=[]){
 const entries=new Map();
 for(const attempt of [...attempts].sort((a,b)=>date(a.createdAt)-date(b.createdAt))){
  for(const result of attempt.results||[]){const key=`${result.topic||'unknown'}|${result.tag||'general'}`;
   if(!entries.has(key))entries.set(key,{key,topic:result.topic||'unknown',tag:result.tag||'general',firstSeen:attempt.createdAt,lastSeen:attempt.createdAt,wrong:0,correctAfter:0,history:[],confidentWrong:0,guessedRight:0});
   const e=entries.get(key);
   // Correct answers on the same topic count as follow-up evidence, not certain resolution.
   for(const other of entries.values())if(other.topic===result.topic&&other.wrong>0&&result.isCorrect&&other.key!==key){other.correctAfter++;}
   if(result.isCorrect){if(e.wrong)e.correctAfter++;if(result.confidence==='guess')e.guessedRight++;continue;}
   e.wrong++;e.lastSeen=attempt.createdAt;
   if(!e.firstSeen)e.firstSeen=attempt.createdAt;
   if(result.confidence==='sure')e.confidentWrong++;
   e.history.push({at:attempt.createdAt,questionId:result.questionId,confidence:result.confidence||null});
  }
 }
 for(const item of language){for(const issue of item.issues||[]){const key=`${item.kind}|${issue.code}`;if(!entries.has(key))entries.set(key,{key,topic:item.kind,tag:issue.code,firstSeen:item.createdAt,lastSeen:item.createdAt,wrong:0,correctAfter:0,history:[],confidentWrong:0,guessedRight:0});const entry=entries.get(key);entry.wrong++;entry.lastSeen=item.createdAt;entry.history.push({at:item.createdAt,questionId:item.id,confidence:null});}}
 return [...entries.values()].filter(x=>x.wrong).map(x=>({...x,history:x.history.slice(-12),status:x.correctAfter>=3?'progressing':'practice',evidence:x.wrong+x.correctAfter})).sort((a,b)=>b.wrong-a.wrong).slice(0,50);
}
export function detectiveResult(original,followUps,answers){
 if(!original||original.isCorrect||!Array.isArray(followUps)||followUps.length<2||followUps.length>3)return null;
 if(!Array.isArray(answers)||answers.length!==followUps.length)return null;
 if(new Set(answers.map(a=>a?.questionId)).size!==followUps.length)return null;
 let correct=0;const details=[];
 for(const q of followUps){const ans=answers.find(x=>x?.questionId===q.id);if(!ans||!Number.isInteger(ans.selected)||ans.selected<0||ans.selected>=q.options.length)return null;const ok=ans.selected===q.correct;correct+=Number(ok);details.push({questionId:q.id,selected:ans.selected,correct:q.correct,isCorrect:ok,explanation:q.explanation||null});}
 return {correct,total:followUps.length,signal:correct===followUps.length?'possibly_inattention':correct===0?'consistent_gap':'mixed_evidence',details};
}
const feedbackIssue=(code,fragment)=>({code,fragment});
export function writingFeedback(raw){
 const text=cleanText(raw,5,3000);if(!text)return null;
 const issues=[];const add=(code,fragment)=>{if(!issues.some(i=>i.code===code))issues.push(feedbackIssue(code,fragment));};
 if(/^[a-z]/.test(text))add('capital_start',text.slice(0,35));
 if(!/[.!?]$/.test(text))add('ending_punctuation',text.slice(-35));
 if(/\bi\b/.test(text))add('capital_i','i');
 if(/\b(?:he|she|it) go\b/i.test(text))add('third_person_go','he/she/it go');
 if(/\bgo to home\b/i.test(text))add('go_home','go to home');
 if(/\b(?:i|we|they|you) is\b/i.test(text))add('be_agreement','I/you/we/they is');
 if(/\b(?:he|she|it) are\b/i.test(text))add('be_agreement','he/she/it are');
 if(/\bmore better\b/i.test(text))add('double_comparative','more better');
 if(/\s{2,}/.test(text))add('extra_spaces','  ');
 const words=(text.match(/\b[\w’']+\b/g)||[]).length;
 return {wordCount:words,issues,limited:true};
}
export const speakingPrompts=[
 {id:'routine',en:'Describe your usual day after school.',ru:'Расскажи о своём обычном дне после школы.',uz:'Maktabdan keyingi odatiy kuning haqida gapir.'},
 {id:'hobby',en:'Tell me about a hobby you enjoy and why.',ru:'Расскажи о любимом занятии и почему оно тебе нравится.',uz:'Sevimli mashg‘uloting va nima uchun yoqishini ayt.'},
 {id:'school',en:'What subject would you like to improve and why?',ru:'Какой предмет ты хочешь улучшить и почему?',uz:'Qaysi fandan yaxshiroq bo‘lmoqchisan va nega?'}
];
export function planFromClass(topicRows,locale='ru'){
 const rows=[...topicRows].filter(x=>Number.isFinite(x.accuracy)&&Number(x.total||x.answers||0)>=3).sort((a,b)=>a.accuracy-b.accuracy);
 const target=rows[0];
 const captions={
  ru:['0–5 мин: вспомнить правило и дать пример','5–12 мин: разобрать две типичные ошибки','12–23 мин: упражнения в парах и самостоятельная практика','23–30 мин: короткая проверка и домашнее задание'],
  uz:['0–5 daqiqa: qoidani eslash va misol','5–12 daqiqa: ikki xatoni tushuntirish','12–23 daqiqa: juftlik va mustaqil mashq','23–30 daqiqa: qisqa test va uy vazifasi'],
  en:['0–5 min: revisit the rule with an example','5–12 min: work through two common errors','12–23 min: paired and independent practice','23–30 min: quick check and follow-up task']
 };
 const steps=captions[locale]||captions.en;
 if(!target)return {source:'template',topic:null,steps,sampleSize:0,reason:'insufficient_data'};
 return {source:'template',topic:target.key||target.topic,steps,sampleSize:target.total||target.answers||0,accuracy:target.accuracy,reason:'class_most_difficult_topic'};
}
export function questionQuality(test,attempts,reports=[]){
 const qs=test?.questions||[];return qs.map(q=>{const answers=attempts.flatMap(a=>a.results||[]).filter(r=>r.questionId===q.id);const wrong=answers.filter(r=>!r.isCorrect).length;const reportsCount=reports.filter(r=>r.questionId===q.id).length;
 return {questionId:q.id,text:q.text,total:answers.length,wrong,wrongRate:answers.length?Math.round(100*wrong/answers.length):null,reports:reportsCount,flagged:reportsCount>0||(answers.length>=5&&wrong/answers.length>=.8)};
 });
}
export function weakGroups(students,attempts,topics){
 return topics.map(t=>{const list=students.map(s=>{const results=attempts.filter(a=>a.userId===s.id).flatMap(a=>a.results||[]).filter(r=>r.topic===t);const total=results.length;const correct=results.filter(x=>x.isCorrect).length;return {id:s.id,name:s.name,total,accuracy:total?Math.round(correct*100/total):null};}).filter(x=>x.total>=3&&x.accuracy<65);return {topic:t,students:list};}).filter(x=>x.students.length);
}
export function courseProgress(course,attempts){return (course.modules||[]).map((m,i)=>{
 const matching=attempts.filter(a=>date(a.createdAt)>=date(course.createdAt)&&a.results?.some(r=>r.topic===m.topic));
 const best=matching.length?Math.max(...matching.map(a=>{const topicResults=a.results.filter(r=>r.topic===m.topic);return Math.round(100*topicResults.filter(r=>r.isCorrect).length/topicResults.length)})):null;
 return {index:i,topic:m.topic,title:m.title,best,completed:best!==null&&best>=80};
});}
export function weeklyDigest(user,attempts,now=Date.now()){
 const from=now-7*86400000;const arr=attempts.filter(a=>a.userId===user.id&&date(a.createdAt)>=from&&date(a.createdAt)<=now);
 return {attempts:arr.length,answered:arr.reduce((n,a)=>n+(a.total||0),0),correct:arr.reduce((n,a)=>n+(a.score||0),0),topics:[...new Set(arr.flatMap(a=>(a.results||[]).map(r=>r.topic)))].length};
}
export const isoWeek=timestamp=>{const d=new Date(timestamp),day=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-day+3);const first=new Date(Date.UTC(d.getUTCFullYear(),0,4));return `${d.getUTCFullYear()}-W${String(1+Math.round(((d-first)/86400000-3+(first.getUTCDay()+6)%7)/7)).padStart(2,'0')}`;};
