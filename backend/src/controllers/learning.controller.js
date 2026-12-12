import {topicDefinitions} from '../questions.js';
import {asyncRoute, bad, shuffle, ts} from '../utils/http.js';
import {store} from '../storage.js';
import {assignmentIsAvailable, progressAchievements} from '../teacher-tools.js';
import {publicQuestion} from '../test-builder.js';
import {topicExists} from '../services/topic.service.js';
import {pickAdaptiveQuestions, publicQuestions, comparePeriods} from '../v17-tools.js';
import {quotaService} from '../services/quota.service.js';
import {randomUUID} from 'node:crypto';
import {recordReviews} from '../services/review.service.js';
import {analyze} from '../analytics.js';
import {reviewCards} from '../review-engine.js';
import {publicPlacement, gradePlacement, studyActivity} from '../v18-tools.js';

// learning controllers: HTTP handlers extracted from the former monolithic server.js.
export const getTopics = (req,res)=>res.json({topics:topicDefinitions});

export const getQuiz = asyncRoute(async(req,res)=>{
 if(req.query.assignmentId){
   if(req.user.role!=='student')return bad(res,403,'Student access required');
   const assignment=await store.byId('assignments',String(req.query.assignmentId));
   if(!assignmentIsAvailable(assignment,req.user))return bad(res,404,'Assignment not available');
   if(assignment.testId){
     const test=await store.byId('teacherTests',assignment.testId);
     if(!test||test.classId!==assignment.classId)return bad(res,404,'Test not found');
     return res.json({topic:test.topic,title:test.title,assignmentId:assignment.id,questions:test.questions.map(publicQuestion)});
   }
   req.query.topic=assignment.topic;
 }

 const topic=String(req.query.topic||'all');if(topic!=='all'&&!topicExists(topic))return bad(res,400,'Unknown topic');
 const limit=Math.max(1,Math.min(20,Number.parseInt(req.query.limit,10)||12));
 const bank=(await store.all('questions')).filter(q=>topic==='all'||q.topic===topic);
 let sample=[];
 if(req.query.adaptive==='true'){
   const attempts=(await store.all('attempts')).filter(a=>a.userId===req.user.id);
   const picked=pickAdaptiveQuestions(bank,attempts,topic,limit);
   return res.json({topic,adaptive:true,difficulty:picked.difficulty,questions:publicQuestions(picked.questions)});
 }
 if(topic==='all'){
   const groups=topicDefinitions.map(t=>shuffle(bank.filter(q=>q.topic===t.key)));
   while(sample.length<limit&&groups.some(g=>g.length))for(const g of groups)if(g.length&&sample.length<limit)sample.push(g.shift());
   sample=shuffle(sample);
 } else sample=shuffle(bank).slice(0,Math.min(limit,Math.max(1,bank.length-2))); // reserve at least 2 unseen questions for WhyChain
 res.json({topic,questions:sample.map(q=>({id:q.id,topic:q.topic,text:q.text,options:q.options,difficulty:q.difficulty}))});
});

export const postQuizSubmit = asyncRoute(async(req,res)=>{
 const {answers,assignmentId}=req.body||{};
 if(!Array.isArray(answers)||answers.length<1||answers.length>20)return bad(res,400,'Expected 1 to 20 answers');
 if(answers.some(a=>typeof a?.questionId!=='string'||!Number.isInteger(a.selected)||a.selected<0||a.selected>3))return bad(res,400,'Invalid answer');
 const ids=answers.map(a=>a.questionId);
 if(new Set(ids).size!==ids.length)return bad(res,400,'Duplicate question IDs');
 const bank=await store.all('questions');
 const assignment=assignmentId?await store.byId('assignments',assignmentId):null;
 if(assignmentId&&!assignmentIsAvailable(assignment,req.user))return bad(res,403,'Assignment not available');
 let expectedTest=null;
 if(assignment?.testId){
   expectedTest=await store.byId('teacherTests',assignment.testId);
   if(!expectedTest||expectedTest.classId!==assignment.classId)return bad(res,404,'Custom test not found');
   const expected=expectedTest.questions.map(q=>q.id);
   if(ids.length!==expected.length||expected.some(id=>!ids.includes(id)))return bad(res,400,'Answer every question in the assigned test');
 }
 const source=expectedTest?expectedTest.questions:bank;
 const found=ids.map(id=>source.find(q=>q.id===id));
 if(found.some(q=>!q))return bad(res,400,'Unknown question');
 if(assignmentId){
  if(found.some(q=>q.topic!==assignment.topic))return bad(res,400,'Incorrect assignment topic');
  if(!expectedTest&&found.length<8)return bad(res,400,'An assignment requires at least 8 answers');
  if((await store.all('attempts')).some(a=>a.userId===req.user.id&&a.assignmentId===assignmentId))return bad(res,409,'Assignment already completed');
 }
 const results=answers.map((a,i)=>{
   const q=found[i];return {confidence:['sure','unsure','guess'].includes(a.confidence)?a.confidence:null,questionId:q.id,topic:q.topic,text:q.text,options:q.options,
      selected:a.selected,correct:q.correct,isCorrect:a.selected===q.correct,
      tag:a.selected===q.correct?null:(q.tag||'teacher_test'),explanation:q.explanation||{en:'Review the correct answer.'}};
 });
 const topic=found.every(q=>q.topic===found[0].topic)?found[0].topic:'all';
 const quota=await quotaService.checkAnswerQuota(req.user.id,results.length);if(!quota.allowed)return bad(res,429,`Monthly answer limit reached for ${quota.plan}: ${quota.used}/${quota.limit}. Upgrade your plan to continue.`);
 const doc={id:randomUUID(),userId:req.user.id,topic,assignmentId:assignment?.id||null,score:results.filter(r=>r.isCorrect).length,total:results.length,results,createdAt:ts()};
 await store.insert('attempts',doc);
 await recordReviews(req.user.id,results);
 res.status(201).json({attempt:doc,analytics:analyze((await store.all('attempts')).filter(a=>a.userId===req.user.id))});
});

export const getWhychain = asyncRoute(async(req,res)=>{
 const a=await store.byId('attempts',String(req.query.attemptId||''));
 if(!a||a.userId!==req.user.id)return bad(res,404,'Attempt not found');
 const r=a.results.find(x=>x.questionId===req.query.questionId);
 if(!r||r.isCorrect)return bad(res,400,'Choose an incorrect answer');
 const bank=await store.all('questions');
 const used=new Set(a.results.map(x=>x.questionId));
 const matches=bank.filter(x=>x.topic===r.topic&&x.tag===r.tag&&!used.has(x.id));
 const fallback=bank.filter(x=>x.topic===r.topic&&!used.has(x.id));
 const q=shuffle(matches.length?matches:fallback)[0];
 if(!q)return bad(res,404,'No further questions for this topic');
 res.json({question:{id:q.id,topic:q.topic,text:q.text,options:q.options},pattern:r.tag});
});

export const getAnalytics = asyncRoute(async(req,res)=>{
 const data=analyze((await store.all('attempts')).filter(a=>a.userId===req.user.id));
 res.json({...data,achievements:progressAchievements(data)});
});

export const getAttempts = asyncRoute(async(req,res)=>{
 const attempt=await store.byId('attempts',req.params.id);
 if(!attempt||attempt.userId!==req.user.id)return bad(res,404,'Result not found');res.json({attempt});
});

export const getStudyPlan = asyncRoute(async(req,res)=>{
 const attempts=(await store.all('attempts')).filter(a=>a.userId===req.user.id);
 const stats=analyze(attempts);
 const newest=topic=>attempts.filter(a=>a.results?.some(r=>r.topic===topic)).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))[0];
 const plans=[...stats.recommendations];
 if(plans.length===0&&stats.totalAnswers>0){
   plans.push(...stats.topics.filter(t=>t.status==='strong').slice(0,3).map(t=>({topic:t.key,reason:'maintenance',accuracy:t.accuracy,total:t.total})));
 }
 const plan=plans.map(p=>{
   const recent=newest(p.topic);
   const suggested=p.reason==='maintenance'&&recent?new Date(Date.parse(recent.createdAt)+3*86400000).toISOString():new Date().toISOString();
   return {...p,suggestedReviewAt:suggested};
 });
 res.json({plan,patterns:stats.patterns.slice(0,6)});
});

export const getReviews = asyncRoute(async(req,res)=>{
 const cards=reviewCards((await store.all('reviewSchedules')).filter(x=>x.userId===req.user.id));
 res.json({due:cards.filter(x=>x.due),upcoming:cards.filter(x=>!x.due),total:cards.length});
});

export const getPlacement = asyncRoute(async(req,res)=>{
 const latest=(await store.all('placementAttempts')).filter(a=>a.userId===req.user.id).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))[0];
 res.json({questions:publicPlacement(),latest:latest?{estimatedLevel:latest.estimatedLevel,levels:latest.levels,score:latest.score,total:latest.total,createdAt:latest.createdAt}:null});
});

export const postPlacementSubmit = asyncRoute(async(req,res)=>{
 const result=gradePlacement(req.body?.answers);
 if(!result)return bad(res,400,'Invalid placement answers');
 const quota=await quotaService.checkAnswerQuota(req.user.id,result.total);if(!quota.allowed)return bad(res,429,`Monthly answer limit reached for ${quota.plan}: ${quota.used}/${quota.limit}. Upgrade your plan to continue.`);
 const record={id:randomUUID(),userId:req.user.id,...result,createdAt:ts()};
 await store.insert('placementAttempts',record);
 res.json({result:{...result,createdAt:record.createdAt}});
});

export const getGoals = asyncRoute(async(req,res)=>{
 const attempts=(await store.all('attempts')).filter(a=>a.userId===req.user.id);
 res.json({activity:studyActivity(attempts,req.user.dailyGoal||10)});
});

export const patchGoals = asyncRoute(async(req,res)=>{
 const target=Number(req.body?.target);
 if(![5,10,15,20].includes(target))return bad(res,400,'Invalid daily target');
 await store.update('users',req.user.id,{dailyGoal:target});
 const attempts=(await store.all('attempts')).filter(a=>a.userId===req.user.id);
 res.json({activity:studyActivity(attempts,target)});
});

export const getProgressCompare = asyncRoute(async(req,res)=>{
 const attempts=(await store.all('attempts')).filter(x=>x.userId===req.user.id);
 res.json(comparePeriods(attempts,req.query.days));
});

export const getCalendar = asyncRoute(async(req,res)=>{
 const user=req.user;
 const classIds=user.role==='teacher'?(await store.all('classes')).filter(c=>c.teacherId===user.id).map(c=>c.id):user.classIds||[];
 const assignments=(await store.all('assignments')).filter(a=>!a.archived&&classIds.includes(a.classId)&&(!a.studentId||a.studentId===user.id||user.role==='teacher'));
 const completed=new Set((await store.all('attempts')).filter(a=>a.userId===user.id&&a.assignmentId).map(a=>a.assignmentId));
 res.json({assignments:assignments.map(a=>({id:a.id,title:a.title,topic:a.topic,classId:a.classId,studentId:a.studentId||null,dueAt:a.dueAt||null,createdAt:a.createdAt,completed:completed.has(a.id)})).sort((a,b)=>String(a.dueAt||'9999').localeCompare(String(b.dueAt||'9999')))});
});
