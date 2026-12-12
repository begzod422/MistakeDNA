import test from 'node:test';
import assert from 'node:assert/strict';
import {registerV19} from '../src/v19-routes.js';
const source=[{id:'old',text:'Choose correct sentence now',topic:'articles',tag:'article_a',options:['I is here','I am here','I are here','I be here'],correct:1,explanation:{en:'Use am'}},
 {id:'new1',topic:'articles',tag:'article_a',text:'What is the sentence?',options:['a','b','c','d'],correct:0},
 {id:'new2',topic:'articles',tag:'article_a',text:'Choose the best word',options:['a','b','c','d'],correct:1}];
function setup(){
 const docs={users:[{id:'student',name:'Student',role:'student',classIds:['c1'],telegramChatId:'100'},{id:'other',name:'Other',role:'student',classIds:[]},{id:'teacher',name:'Teacher',role:'teacher'},{id:'stranger',role:'teacher'}],classes:[{id:'c1',teacherId:'teacher',name:'English'}],attempts:[{id:'a1',userId:'student',createdAt:'2026-11-19T00:00:00Z',topic:'articles',score:0,total:1,results:[{...source[0],questionId:'old',isCorrect:false,selected:0}]}],questions:source,teacherTests:[],assignments:[],questionReports:[],questionReviews:[],supportTickets:[],languageSubmissions:[],detectiveReviews:[],lessonPlans:[],courses:[]};
 let seq=0;
 const store={async all(name){return (docs[name]||[]).map(x=>structuredClone(x))},async byId(name,id){return structuredClone((docs[name]||[]).find(x=>x.id===id)||null)},async insert(name,item){docs[name]??=[];docs[name].push(structuredClone(item));return item},async update(name,id,patch){const x=docs[name]?.find(x=>x.id===id);Object.assign(x,structuredClone(patch));return x}};
 const routes=[];const app={get:(p,...handlers)=>routes.push(['GET',p,handlers]),post:(p,...handlers)=>routes.push(['POST',p,handlers]),patch:(p,...handlers)=>routes.push(['PATCH',p,handlers])};
 const requireUser=(_req,_res,next)=>next();const teacherOnly=(req,res,next)=>req.user?.role==='teacher'?next():res.status(403).json({error:'Teacher only'});const studentOnly=(req,res,next)=>req.user?.role==='student'?next():res.status(403).json({error:'Student only'});
 registerV19(app,{store,requireUser,teacherOnly,studentOnly,topicDefinitions:[{key:'articles',name:{en:'Articles'}}],randomId:()=>`uuid${++seq}`});
 async function call(method,path,userId,body={}){
  const entry=routes.find(([verb,pattern])=>verb===method&&new RegExp('^'+pattern.replace(/:[^/]+/g,'[^/]+')+'$').test(path));if(!entry)throw new Error('Route not registered: '+path);
  const names=[...entry[1].matchAll(/:([^/]+)/g)].map(x=>x[1]);const vals=path.split('/'),parts=entry[1].split('/');const params={};for(let i=0;i<parts.length;i++)if(parts[i].startsWith(':'))params[parts[i].slice(1)]=vals[i];
  const user=docs.users.find(x=>x.id===userId),req={user,params,body,query:{}};const res={statusCode:200,headersSent:false,status(v){this.statusCode=v;return this},json(v){this.body=v;this.headersSent=true;return this}};
  const hs=entry[2];let nextCalled=false;
  for(const handler of hs){nextCalled=false;await handler(req,res,(err)=>{if(err)throw err;nextCalled=true});if(res.headersSent||!nextCalled)break;}
  return res;
 }
 return {call,docs};
}
test('learner passport is scoped to own attempts; teacher denied',async()=>{const {call}=setup();const a=await call('GET','/api/v19/passport','student');assert.equal(a.body.entries[0].wrong,1);assert.equal((await call('GET','/api/v19/passport','teacher')).statusCode,403)});
test('detective does not leak answer key before submission',async()=>{const {call,docs}=setup();const get=await call('GET','/api/v19/detective/a1/old','student');assert.equal(get.statusCode,200);assert.equal(get.body.questions.length,2);assert.equal(Object.hasOwn(get.body.questions[0],'correct'),false);
 const bad=await call('POST','/api/v19/detective/a1/old','student',{answers:[{questionId:'new1',selected:0}]});assert.equal(bad.statusCode,400);
 const good=await call('POST','/api/v19/detective/a1/old','student',{answers:[{questionId:'new1',selected:0},{questionId:'new2',selected:1}]});assert.equal(good.statusCode,201);assert.equal(good.body.review.signal,'possibly_inattention');assert.equal(docs.detectiveReviews.length,1);
 assert.equal((await call('GET','/api/v19/detective/a1/old','other')).statusCode,404);
});
test('language coaching saves only feedback not the submitted text',async()=>{const {call,docs}=setup();let r=await call('POST','/api/v19/language/writing','student',{text:'i go to home.'});assert.equal(r.statusCode,201);assert.equal(docs.languageSubmissions.length,1);assert.equal(Object.hasOwn(docs.languageSubmissions[0],'text'),false);assert.equal(r.body.result.source,'rules');
 r=await call('POST','/api/v19/language/speaking','student',{promptId:'not-a-prompt',text:'I go home.'});assert.equal(r.statusCode,400);
 assert.equal((await call('GET','/api/v19/language/history','other')).body.history.length,0);
});
test('support ticket can be created and is only visible to its author',async()=>{const {call}=setup();const c=await call('POST','/api/v19/support/tickets','student',{category:'question',subject:'Cannot log in',message:'The login form gives an error'});assert.equal(c.statusCode,201);
 assert.equal((await call('GET','/api/v19/support/tickets','student')).body.tickets.length,1);assert.equal((await call('GET','/api/v19/support/tickets','other')).body.tickets.length,0);
});
test('weekly digest requires linked telegram and can be disabled',async()=>{const {call}=setup();assert.equal((await call('PATCH','/api/v19/weekly','other',{enabled:true})).statusCode,409);assert.equal((await call('PATCH','/api/v19/weekly','student',{enabled:true})).body.enabled,true);assert.equal((await call('PATCH','/api/v19/weekly','student',{enabled:false})).body.enabled,false)});
test('teacher routes reject other teachers, and smart groups forbid outside learners',async()=>{const {call}=setup();assert.equal((await call('GET','/api/v19/teacher/classes/c1/overview','stranger')).statusCode,404);
 const r=await call('POST','/api/v19/teacher/classes/c1/smart-assign','teacher',{topic:'articles',title:'Practice articles',studentIds:['other']});assert.equal(r.statusCode,403);
 const ok=await call('POST','/api/v19/teacher/classes/c1/smart-assign','teacher',{topic:'articles',title:'Practice articles',studentIds:['student']});assert.equal(ok.statusCode,201);
});
test('teacher courses appear only to current class members',async()=>{const {call}=setup();const r=await call('POST','/api/v19/teacher/classes/c1/courses','teacher',{title:'English grammar',description:'Course',modules:[{title:'Learn articles',topic:'articles'}]});assert.equal(r.statusCode,201);
 assert.equal((await call('GET','/api/v19/courses','student')).body.courses.length,1);assert.equal((await call('GET','/api/v19/courses','other')).body.courses.length,0);
});
test('question revision does not rewrite a previously graded attempt',async()=>{const {call,docs}=setup();docs.teacherTests.push({id:'test1',teacherId:'teacher',classId:'c1',title:'Starter test',topic:'articles',questions:Array.from({length:4},(_,i)=>({id:'test1_'+i,text:'Choose the correct answer '+i,options:['apple','orange','banana','pear'],correct:0,explanation:{en:'fruit'}}))});docs.assignments.push({id:'asg1',testId:'test1',topic:'articles',classId:'c1',title:'Starter test'});
 const replacement={text:'Choose correct option now',options:['a','b','c','d'],correct:2,explanation:'Explanation'};
 const r=await call('POST','/api/v19/teacher/classes/c1/quality/test1_0/revise','teacher',{question:replacement});assert.equal(r.statusCode,201);assert.equal(docs.teacherTests.length,2);assert.equal(docs.teacherTests[0].archived,true);assert.equal(docs.assignments.length,2);assert.equal(docs.attempts[0].results[0].questionId,'old');assert.equal(docs.teacherTests[1].questions[0].correct,2);
});
