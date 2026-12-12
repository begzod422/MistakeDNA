import {asyncRoute, ts, bad} from '../utils/http.js';
import {randomBytes, randomUUID} from 'node:crypto';
import {store} from '../storage.js';
import {hashLinkCode} from '../telegram-student.js';
import {linkTtl} from '../config/env.js';
import {assignmentsForStudent, notesForStudent} from '../teacher-tools.js';
import {validateMessage} from '../v17-tools.js';

// student controllers: HTTP handlers extracted from the former monolithic server.js.
export const postTelegramLinkCode = asyncRoute(async(req,res)=>{
 const code=randomBytes(8).toString('hex').toUpperCase();
 await store.insert('telegramLinks',{id:randomUUID(),userId:req.user.id,codeHash:hashLinkCode(code),expiresAt:new Date(Date.now()+linkTtl).toISOString(),createdAt:ts(),usedAt:null});
 res.json({code,expiresAt:new Date(Date.now()+linkTtl).toISOString()});
});

export const getTelegramStatus = (req,res)=>res.json({linked:!!req.user.telegramChatId,botConfigured:!!process.env.TELEGRAM_BOT_TOKEN?.trim()});

export const postTelegramUnlink = asyncRoute(async(req,res)=>{
 await store.update('users',req.user.id,{telegramChatId:null});res.json({ok:true});
});

export const postClassesJoin = asyncRoute(async(req,res)=>{
 const code=String(req.body?.code||'').trim().toUpperCase();
 if(code.length<6||code.length>16)return bad(res,400,'Invalid invitation code');
 const c=(await store.all('classes')).find(x=>x.joinCode===code);
 if(!c)return bad(res,404,'Class code not found');
 const classIds=[...new Set([...(req.user.classIds||[]),c.id])];
 await store.update('users',req.user.id,{classIds});res.json({class:{id:c.id,name:c.name}});
});

export const postClassesLeave = asyncRoute(async(req,res)=>{
 const classId=req.body?.classId;
 if(typeof classId!=='string'||!req.user.classIds?.includes(classId))return bad(res,404,'Class not found');
 await store.update('users',req.user.id,{classIds:req.user.classIds.filter(id=>id!==classId)});
 res.json({ok:true});
});

export const getClassesMy = asyncRoute(async(req,res)=>{
 const ids=req.user.classIds||[];const classes=(await store.all('classes')).filter(c=>ids.includes(c.id)).map(({id,name})=>({id,name}));
 const assignments=assignmentsForStudent((await store.all('assignments')).filter(a=>ids.includes(a.classId)),req.user.id);
 const notes=notesForStudent(await store.all('teacherNotes'),req.user.id,ids);
 const groups=await store.all('classes');
 const teachers=await store.all('users');
 const doneIds=new Set((await store.all('attempts')).filter(a=>a.userId===req.user.id&&a.assignmentId).map(a=>a.assignmentId));
 res.json({classes,assignments:assignments.map(a=>({...a,completed:doneIds.has(a.id)})),
   notes:notes.slice(0,20).map(n=>({id:n.id,classId:n.classId,className:groups.find(c=>c.id===n.classId)?.name||'',
    teacherName:teachers.find(u=>u.id===n.teacherId)?.name||'',message:n.message,createdAt:n.createdAt}))});
});

export const postQuestionsReport = asyncRoute(async(req,res)=>{
 const attempt=await store.byId('attempts',String(req.body?.attemptId||''));
 const questionId=String(req.body?.questionId||'');
 if(!attempt||attempt.userId!==req.user.id||!attempt.results?.some(q=>q.questionId===questionId))return bad(res,404,'Question unavailable');
 const description=validateMessage(req.body?.description);
 if(!description||description.length>500)return bad(res,400,'Describe the problem (2–500 characters)');
 const report={id:randomUUID(),userId:req.user.id,attemptId:attempt.id,questionId,description,status:'open',createdAt:ts()};
 await store.insert('questionReports',report);
 const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_SUPPORT_ADMIN_CHAT_ID;
 if(token&&chat){
   const safe=description.replace(/[<>]/g,'');
   void fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:chat,text:`📝 MistakeDNA question report\nID: ${report.id}\nQuestion: ${questionId}\nDetails: ${safe}`}),signal:AbortSignal.timeout(5000)}).catch(()=>{});
 }
 res.status(201).json({reportId:report.id});
});
