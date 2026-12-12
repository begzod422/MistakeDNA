import {asyncRoute, bad, shuffle, ts} from '../utils/http.js';
import {store} from '../storage.js';
import {publicQuestions, gradeQuestionSet, validateMessage, liveStats} from '../v17-tools.js';
import {topicExists} from '../services/topic.service.js';
import {randomUUID, randomBytes} from 'node:crypto';
import {quotaService} from '../services/quota.service.js';
import {recordReviews} from '../services/review.service.js';

// classroom controllers: HTTP handlers extracted from the former monolithic server.js.
export const getExamsActive = asyncRoute(async(req,res)=>{
 const sessions=(await store.all('examSessions')).filter(x=>x.userId===req.user.id&&x.status==='open'&&Date.parse(x.expiresAt)>Date.now()).sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt));
 const s=sessions[0];if(!s)return res.json({session:null,questions:[]});
 const bank=await store.all('questions');const questions=s.questionIds.map(id=>bank.find(q=>q.id===id));
 if(questions.some(q=>!q))return bad(res,404,'Question unavailable');
 res.json({session:{id:s.id,topic:s.topic,expiresAt:s.expiresAt},questions:publicQuestions(questions)});
});

export const postExamsStart = asyncRoute(async(req,res)=>{
 const topic=String(req.body?.topic||'all');
 if(topic!=='all'&&!topicExists(topic))return bad(res,400,'Unknown topic');
 const existing=(await store.all('examSessions')).find(x=>x.userId===req.user.id&&x.status==='open'&&Date.parse(x.expiresAt)>Date.now());
 if(existing){
   const bank=await store.all('questions');const questions=existing.questionIds.map(id=>bank.find(q=>q.id===id));
   if(questions.some(q=>!q))return bad(res,404,'Question unavailable');
   return res.json({session:{id:existing.id,topic:existing.topic,expiresAt:existing.expiresAt},questions:publicQuestions(questions)});
 }
 const bank=(await store.all('questions')).filter(q=>topic==='all'||q.topic===topic);
 const questions=shuffle(bank).slice(0,12);
 if(questions.length<8)return bad(res,400,'Not enough exam questions');
 const session={id:randomUUID(),userId:req.user.id,topic,questionIds:questions.map(q=>q.id),startedAt:ts(),expiresAt:new Date(Date.now()+12*60000).toISOString(),status:'open'};
 await store.insert('examSessions',session);
 res.status(201).json({session:{id:session.id,topic,expiresAt:session.expiresAt},questions:publicQuestions(questions)});
});

export const postExamsSubmit = asyncRoute(async(req,res)=>{
 const session=await store.byId('examSessions',req.params.id);
 if(!session||session.userId!==req.user.id)return bad(res,404,'Exam not found');
 if(session.status!=='open')return bad(res,409,'Exam already submitted');
 if(Date.now()>Date.parse(session.expiresAt)+120000)return bad(res,410,'Exam expired');
 const bank=await store.all('questions');const questions=session.questionIds.map(id=>bank.find(q=>q.id===id));
 if(questions.some(q=>!q))return bad(res,404,'Question unavailable');
 const grading=gradeQuestionSet(questions,req.body?.answers,{allowPartial:true});
 if(grading.error)return bad(res,400,grading.error);
 if((await store.all('attempts')).some(a=>a.examSessionId===session.id))return bad(res,409,'Exam already submitted');
 const quota=await quotaService.checkAnswerQuota(req.user.id,grading.total);if(!quota.allowed)return bad(res,429,`Monthly answer limit reached for ${quota.plan}: ${quota.used}/${quota.limit}. Upgrade your plan to continue.`);
 const attempt={id:randomUUID(),userId:req.user.id,topic:session.topic,examSessionId:session.id,score:grading.score,total:grading.total,results:grading.results,createdAt:ts()};
 await store.insert('attempts',attempt);await store.update('examSessions',session.id,{status:'submitted',submittedAt:ts()});
 await recordReviews(req.user.id,grading.results);
 res.status(201).json({attempt});
});

export const getChats = asyncRoute(async(req,res)=>{
 const messages=(await store.all('chatMessages')).filter(m=>m.classId===req.params.classId&&m.studentId===req.params.studentId).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
 res.json({messages:messages.slice(-100).map(({id,senderId,text,createdAt})=>({id,senderId,text,createdAt})),me:req.user.id});
});

export const postChats = asyncRoute(async(req,res)=>{
 const text=validateMessage(req.body?.text);if(!text)return bad(res,400,'Message should contain 2–800 characters');
 const message={id:randomUUID(),classId:req.params.classId,studentId:req.params.studentId,teacherId:req.chatRoom.teacher.id,senderId:req.user.id,text,createdAt:ts()};
 await store.insert('chatMessages',message);res.status(201).json({message:{id:message.id,senderId:message.senderId,text,createdAt:message.createdAt}});
});

export const postTeacherClassesLive = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.classId);
 if(!klass||klass.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const topic=String(req.body?.topic||'all');if(topic!=='all'&&!topicExists(topic))return bad(res,400,'Unknown topic');
 const bank=(await store.all('questions')).filter(q=>topic==='all'||q.topic===topic);
 const questions=shuffle(bank).slice(0,8);
 if(questions.length<8)return bad(res,400,'Not enough live questions');
 const active=(await store.all('liveSessions')).filter(s=>s.classId===klass.id&&s.status==='open'&&Date.parse(s.expiresAt)>Date.now());
 if(active.length>=2)return bad(res,409,'End an active session first');
 const s={id:randomUUID(),classId:klass.id,teacherId:req.user.id,code:randomBytes(4).toString('hex').toUpperCase(),topic,questionIds:questions.map(q=>q.id),status:'open',createdAt:ts(),expiresAt:new Date(Date.now()+30*60000).toISOString()};
 await store.insert('liveSessions',s);
 res.status(201).json({session:{id:s.id,code:s.code,topic:s.topic,status:s.status,expiresAt:s.expiresAt}});
});

export const getTeacherClassesLive = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.classId);if(!klass||klass.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const students=(await store.all('users')).filter(u=>u.role==='student'&&u.classIds?.includes(klass.id));
 const attempts=await store.all('attempts');
 const sessions=(await store.all('liveSessions')).filter(s=>s.classId===klass.id).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,5);
 res.json({sessions:sessions.map(s=>liveStats(s,students,attempts))});
});

export const postTeacherClassesLiveEnd = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.classId),session=await store.byId('liveSessions',req.params.id);
 if(!klass||klass.teacherId!==req.user.id||!session||session.classId!==klass.id)return bad(res,404,'Session unavailable');
 await store.update('liveSessions',session.id,{status:'ended',endedAt:ts()});res.json({ok:true});
});

export const getLive = asyncRoute(async(req,res)=>{
 const session=(await store.all('liveSessions')).find(s=>s.code===String(req.params.code).toUpperCase());
 if(!session||!req.user.classIds?.includes(session.classId))return bad(res,404,'Session unavailable');
 if(session.status!=='open'||Date.now()>Date.parse(session.expiresAt))return bad(res,410,'Session ended');
 const attempted=(await store.all('attempts')).some(a=>a.userId===req.user.id&&a.liveSessionId===session.id);
 if(attempted)return bad(res,409,'Already completed');
 const bank=await store.all('questions');const questions=session.questionIds.map(id=>bank.find(q=>q.id===id));
 if(questions.some(q=>!q))return bad(res,404,'Question unavailable');
 res.json({session:{id:session.id,code:session.code,topic:session.topic,expiresAt:session.expiresAt},questions:publicQuestions(questions)});
});

export const postLiveSubmit = asyncRoute(async(req,res)=>{
 const session=(await store.all('liveSessions')).find(s=>s.code===String(req.params.code).toUpperCase());
 if(!session||!req.user.classIds?.includes(session.classId))return bad(res,404,'Session unavailable');
 if(session.status!=='open'||Date.now()>Date.parse(session.expiresAt))return bad(res,410,'Session ended');
 if((await store.all('attempts')).some(a=>a.userId===req.user.id&&a.liveSessionId===session.id))return bad(res,409,'Already completed');
 const bank=await store.all('questions');const questions=session.questionIds.map(id=>bank.find(q=>q.id===id));
 if(questions.some(q=>!q))return bad(res,404,'Question unavailable');
 const grading=gradeQuestionSet(questions,req.body?.answers);
 if(grading.error)return bad(res,400,grading.error);
 const quota=await quotaService.checkAnswerQuota(req.user.id,grading.total);if(!quota.allowed)return bad(res,429,`Monthly answer limit reached for ${quota.plan}: ${quota.used}/${quota.limit}. Upgrade your plan to continue.`);
 const attempt={id:randomUUID(),userId:req.user.id,topic:session.topic,liveSessionId:session.id,score:grading.score,total:grading.total,results:grading.results,createdAt:ts()};
 await store.insert('attempts',attempt);await recordReviews(req.user.id,grading.results);
 res.status(201).json({attempt});
});
