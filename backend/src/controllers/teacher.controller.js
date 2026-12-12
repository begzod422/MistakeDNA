import {summarizeClass} from '../analytics.js';
import {asyncRoute, bad, ts} from '../utils/http.js';
import {store} from '../storage.js';
import {randomUUID, randomBytes} from 'node:crypto';
import {canViewStudentInClass, buildStudentProgress} from '../class-student.js';
import {assignmentsForStudent, notesForStudent, validatedNote} from '../teacher-tools.js';
import {topicExists} from '../services/topic.service.js';
import {validateDueAt} from '../v17-tools.js';
import {topicDefinitions} from '../questions.js';
import {alertNewAssignment} from '../services/notification.service.js';
import {validateTeacherTest} from '../test-builder.js';

// teacher controllers: HTTP handlers extracted from the former monolithic server.js.
export const getTeacherClasses = asyncRoute(async(req,res)=>{
 const classes=(await store.all('classes')).filter(c=>c.teacherId===req.user.id);
 const users=await store.all('users');res.json({classes:classes.map(c=>({...c,students:users.filter(u=>u.classIds?.includes(c.id)).length}))});
});

export const postTeacherClasses = asyncRoute(async(req,res)=>{
 const name=req.body?.name;if(typeof name!=='string'||name.trim().length<3||name.length>70)return bad(res,400,'Class name must have 3–70 characters');
 const c={id:randomUUID(),name:name.trim(),teacherId:req.user.id,joinCode:randomBytes(5).toString('hex').toUpperCase(),createdAt:ts()};
 await store.insert('classes',c);res.status(201).json({class:c});
});

export const getTeacherClassesStudents = asyncRoute(async(req,res)=>{
 const c=await store.byId('classes',req.params.id);
 const student=await store.byId('users',req.params.studentId);
 if(!canViewStudentInClass(c,req.user.id,student))return bad(res,404,'Student not found in this class');
 const attempts=(await store.all('attempts')).filter(a=>a.userId===student.id);
 const assignments=assignmentsForStudent((await store.all('assignments')).filter(a=>a.classId===c.id),student.id);
 const notes=notesForStudent(await store.all('teacherNotes'),student.id,[c.id]);
 res.json({class:{id:c.id,name:c.name},student:{id:student.id,name:student.name},
   progress:buildStudentProgress(attempts,assignments),
   notes:notes.slice(0,30).map(n=>({id:n.id,message:n.message,createdAt:n.createdAt}))});
});

export const postTeacherClassesStudentsAssignments = asyncRoute(async(req,res)=>{
 const c=await store.byId('classes',req.params.id);
 const student=await store.byId('users',req.params.studentId);
 if(!canViewStudentInClass(c,req.user.id,student))return bad(res,404,'Student not found in this class');
 const topic=req.body?.topic;
 if(!topicExists(topic))return bad(res,400,'Choose a topic');
 const title=typeof req.body?.title==='string'?req.body.title.trim():'';
 if(title.length>80)return bad(res,400,'Assignment title too long');
 const deadline=validateDueAt(req.body?.dueAt);if(deadline.error)return bad(res,400,deadline.error);
 const a={id:randomUUID(),classId:c.id,studentId:student.id,dueAt:deadline.value,topic,
   title:title||topicDefinitions.find(t=>t.key===topic).name.en,createdAt:ts()};
 await store.insert('assignments',a);
 await alertNewAssignment(a);
 res.status(201).json({assignment:a});
});

export const postTeacherClassesTests = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.id);
 if(!klass||klass.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const parsed=validateTeacherTest(req.body,topicDefinitions.map(t=>t.key));
 if(parsed.error)return bad(res,400,parsed.error);
 const target=req.body?.studentId||null;
 if(target){const student=await store.byId('users',target);if(!canViewStudentInClass(klass,req.user.id,student))return bad(res,404,'Student not found in this class');}
 const deadline=validateDueAt(req.body?.dueAt);if(deadline.error)return bad(res,400,deadline.error);
 const id=randomUUID(),createdAt=ts();
 const test={id,teacherId:req.user.id,classId:klass.id,title:parsed.value.title,topic:parsed.value.topic,
   questions:parsed.value.questions.map((q,i)=>({id:`${id}_${i}`,topic:parsed.value.topic,tag:'teacher_test',text:q.text,options:q.options,correct:q.correct,
     explanation:{ru:q.explanation||'Повтори правило по этой теме.',uz:q.explanation||'Bu mavzudagi qoidani takrorlang.',en:q.explanation||'Review the rule for this topic.'}})),createdAt};
 await store.insert('teacherTests',test);
 const assignment={id:randomUUID(),classId:klass.id,studentId:target,topic:test.topic,title:test.title,testId:id,dueAt:deadline.value,createdAt};
 await store.insert('assignments',assignment);
 await alertNewAssignment(assignment);
 res.status(201).json({test:{id,title:test.title,topic:test.topic,questionCount:test.questions.length},assignment:{id:assignment.id}});
});

export const getTeacherClassesTests = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.id);
 if(!klass||klass.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const tests=(await store.all('teacherTests')).filter(x=>x.classId===klass.id&&x.teacherId===req.user.id&&!x.archived)
   .map(x=>({id:x.id,title:x.title,topic:x.topic,questionCount:x.questions.length,createdAt:x.createdAt}));
 res.json({tests});
});

export const patchTeacherClassesTestsArchive = asyncRoute(async(req,res)=>{
 const klass=await store.byId('classes',req.params.id);
 if(!klass||klass.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const test=await store.byId('teacherTests',req.params.testId);
 if(!test||test.classId!==klass.id||test.teacherId!==req.user.id)return bad(res,404,'Test not found');
 if(!test.archived){
  await store.update('teacherTests',test.id,{archived:true});
  for(const assignment of (await store.all('assignments')).filter(a=>a.testId===test.id))await store.update('assignments',assignment.id,{archived:true});
 }
 res.json({ok:true});
});

export const postTeacherClassesStudentsNotes = asyncRoute(async(req,res)=>{
 const c=await store.byId('classes',req.params.id);
 const student=await store.byId('users',req.params.studentId);
 if(!canViewStudentInClass(c,req.user.id,student))return bad(res,404,'Student not found in this class');
 const message=validatedNote(req.body?.message);
 if(!message)return bad(res,400,'Note must have 3–600 characters');
 const note={id:randomUUID(),classId:c.id,studentId:student.id,teacherId:req.user.id,message,createdAt:ts()};
 await store.insert('teacherNotes',note);
 res.status(201).json({note:{id:note.id,message:note.message,createdAt:note.createdAt}});
});

export const getTeacherClassesReport = asyncRoute(async(req,res)=>{
 const c=await store.byId('classes',req.params.id);if(!c||c.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const students=(await store.all('users')).filter(u=>u.role==='student'&&u.classIds?.includes(c.id));
 const ids=new Set(students.map(s=>s.id));const attempts=(await store.all('attempts')).filter(a=>ids.has(a.userId));
 const assignments=(await store.all('assignments')).filter(a=>a.classId===c.id&&!a.archived);
 res.json({class:c,...summarizeClass(students,attempts,assignments)});
});

export const postTeacherClassesAssignments = asyncRoute(async(req,res)=>{
 const c=await store.byId('classes',req.params.id);if(!c||c.teacherId!==req.user.id)return bad(res,404,'Class not found');
 const topic=req.body?.topic;if(!topicExists(topic))return bad(res,400,'Choose a topic');
 const raw=req.body?.title;const title=typeof raw==='string'?raw.trim():'';
 if(title.length>80)return bad(res,400,'Assignment title too long');
 const deadline=validateDueAt(req.body?.dueAt);if(deadline.error)return bad(res,400,deadline.error);
 const a={id:randomUUID(),classId:c.id,topic,dueAt:deadline.value,title:title||topicDefinitions.find(t=>t.key===topic).name.en,createdAt:ts()};
 await store.insert('assignments',a);await alertNewAssignment(a);res.status(201).json({assignment:a});
});
