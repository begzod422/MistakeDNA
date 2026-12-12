import {randomUUID} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {store,mongoMode,postgresMode} from './storage.js';
import {questions} from './questions.js';
import {challengeQuestions} from './challenge-questions.js';

export async function seed(){
  const current=await store.all('questions');
  const existingIds=new Set(current.map(q=>q.id));
  const stock=[...questions,...challengeQuestions];
  const newQuestions=stock.filter(q=>!existingIds.has(q.id));
  for(const q of newQuestions)await store.insert('questions',q);
  if(newQuestions.length)console.log(`✅ ${newQuestions.length} grammar questions added (total ${current.length+newQuestions.length})`);
  // Bring built-in questions in line with the current bank, so fixes to wording, explanations and answer
  // order reach databases that were seeded by an older version. Past attempts keep their own copy of each question.
  let refreshed=0;
  const byId=new Map(current.map(q=>[q.id,q]));
  for(const q of stock){
    const old=byId.get(q.id);
    if(!old)continue;
    const changed=['topic','text','options','correct','tag','difficulty','explanation'].some(k=>JSON.stringify(old[k])!==JSON.stringify(q[k]));
    if(changed){const {id:_id,...patch}=q;await store.update('questions',q.id,patch);refreshed++;}
  }
  if(refreshed)console.log(`🔄 ${refreshed} built-in questions refreshed`);
  const isDemo=process.env.NODE_ENV!=='production' && (process.env.SEED_DEMO==='true'||(!mongoMode && !postgresMode && process.env.SEED_DEMO!=='false'));
  if(!isDemo)return;
  const users=await store.all('users');
  const passwd=await bcrypt.hash('Demo12345!',10);
  let teacher=users.find(u=>u.email==='teacher@demo.test');
  let student=users.find(u=>u.email==='student@demo.test');
  let studentCreated=false;
  if(!teacher){teacher={id:randomUUID(),email:'teacher@demo.test',name:'Demo Teacher',role:'teacher',passwordHash:passwd,locale:'ru',theme:'dark',classIds:[],createdAt:new Date().toISOString()};await store.insert('users',teacher);}
  if(!student){studentCreated=true;student={id:randomUUID(),email:'student@demo.test',name:'Demo Student',role:'student',passwordHash:passwd,locale:'ru',theme:'dark',classIds:[],createdAt:new Date().toISOString()};await store.insert('users',student);}
  let demoClass=(await store.all('classes')).find(c=>c.teacherId===teacher.id);
  if(!demoClass){demoClass={id:randomUUID(),name:'English A1 • Demo',joinCode:'DEMO2026',teacherId:teacher.id,createdAt:new Date().toISOString()};await store.insert('classes',demoClass);}
  // Only enroll when first creating the demo student. Never undo an intentional departure on restart.
  if(studentCreated&&!student.classIds?.includes(demoClass.id))await store.update('users',student.id,{classIds:[...new Set([...(student.classIds||[]),demoClass.id])]});
  if((await store.all('attempts')).filter(a=>a.userId===student.id).length===0){
    const bank=await store.all('questions');
    for(let i=0;i<3;i++){
      const selected=bank.slice(i*8,i*8+12);
      const results=selected.map((q,j)=>{const chosen=j%3===0?(q.correct+1)%4:q.correct;return {questionId:q.id,topic:q.topic,tag:chosen===q.correct?null:q.tag,text:q.text,options:q.options,selected:chosen,correct:q.correct,isCorrect:chosen===q.correct,explanation:q.explanation};});
      await store.insert('attempts',{id:randomUUID(),userId:student.id,topic:'all',score:results.filter(r=>r.isCorrect).length,total:results.length,results,createdAt:new Date(Date.now()-(3-i)*86400000).toISOString()});
    }
    console.log('✅ Demo results seeded');
  }
  console.log('🔐 Demo: student@demo.test / Demo12345! | teacher@demo.test / Demo12345!');
}
