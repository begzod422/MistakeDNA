import test from 'node:test';
import assert from 'node:assert/strict';
import {validateTeacherTest,publicQuestion} from '../src/test-builder.js';
import {advanceReview,reviewCards} from '../src/review-engine.js';
import {hashLinkCode,usableLink,normalizeLinkCode,studentNotifyText} from '../src/telegram-student.js';
import {summarizeClass} from '../src/analytics.js';
const topics=['present-simple','articles'];
const question=(i)=>({text:`Choose the best answer for question ${i}`,options:[`one ${i}`,`two ${i}`,`three ${i}`,`four ${i}`],correct:1,explanation:'Example explanation'});
test('teacher test validates title topic and 4–20 questions',()=>{
 const good=validateTeacherTest({title:' A1 Grammar ',topic:'articles',questions:[1,2,3,4].map(question)},topics);
 assert.equal(good.value.title,'A1 Grammar');assert.equal(good.value.questions.length,4);
 assert.equal(validateTeacherTest({title:'x',topic:'articles',questions:[1,2,3,4].map(question)},topics).error,'Test title must contain 3–100 characters');
 assert.match(validateTeacherTest({title:'Good',topic:'articles',questions:[question(1)]},topics).error,/4–20/);
 assert.equal(validateTeacherTest({title:'Good',topic:'unknown',questions:[1,2,3,4].map(question)},topics).error,'Unknown test topic');
});
test('teacher test rejects duplicate answers and wrong correct index',()=>{
 const dup=[1,2,3,4].map(question);dup[0].options=['same','same','other','another'];
 assert.match(validateTeacherTest({title:'Good',topic:'articles',questions:dup},topics).error,/distinct/);
 const invalid=[1,2,3,4].map(question);invalid[0].correct=4;
 assert.match(validateTeacherTest({title:'Good',topic:'articles',questions:invalid},topics).error,/correct answer/);
});
test('public custom test never exposes correct answer or explanation',()=>{
 assert.deepEqual(publicQuestion({id:'q',text:'sample',topic:'articles',options:['a','b','c','d'],correct:2,explanation:'secret'}),{id:'q',text:'sample',topic:'articles',options:['a','b','c','d'],difficulty:'teacher'});
});
test('review schedule increases after success and resets after weak result',()=>{
 const start=new Date('2026-11-20T00:00:00Z');const first=advanceReview(null,100,start);
 assert.equal(first.intervalDays,1);assert.equal(first.dueAt,'2026-11-21T00:00:00.000Z');
 const second=advanceReview(first,90,start);assert.equal(second.intervalDays,3);
 const third=advanceReview(second,50,start);assert.equal(third.intervalDays,1);
 assert.equal(reviewCards([{id:'a',dueAt:first.dueAt},{id:'b',dueAt:second.dueAt}],Date.parse('2026-11-22'))[0].due,true);
});
test('telegram link code hashes, expires and notifications omit email',()=>{
 assert.equal(normalizeLinkCode(' 1a 2b '),'1A2B');assert.equal(hashLinkCode('ab'),hashLinkCode('AB'));
 assert.equal(usableLink({usedAt:null,expiresAt:'2026-11-22T00:00:00Z'},Date.parse('2026-11-21')),true);
 assert.equal(usableLink({usedAt:'now',expiresAt:'2026-11-22T00:00:00Z'},Date.parse('2026-11-21')),false);
 assert.match(studentNotifyText('ru','Test','https://mistakedna.vercel.app'),/Новоe|Новое/u);
 assert.doesNotMatch(studentNotifyText('uz','Test','https://mistakedna.vercel.app'),/email|password/i);
});
test('class heatmap includes individual topic rows without email',()=>{
 const users=[{id:'u',name:'Learner',email:'private@example.com'}];
 const answers=Array.from({length:4},()=>({topic:'articles',isCorrect:true}));
 const attempts=[{userId:'u',createdAt:'2026-11-20T00:00:00Z',results:answers}];
 const r=summarizeClass(users,attempts,[]);
 assert.equal(r.studentHeatmap[0].topics.find(t=>t.key==='articles').accuracy,100);
 assert.equal(r.studentHeatmap[0].topics.find(t=>t.key==='present-simple').status,'insufficient');
 assert.equal(JSON.stringify(r).includes('private@example.com'),false);
});
import {tutorFallback} from '../src/tutor-fallback.js';
test('AI Tutor has actual curated extra examples without an API key',()=>{
 const row={topic:'prepositions',options:['on','at','in','for'],correct:1,explanation:{ru:'Для времени используем at.',en:'Use at for times.'}};
 assert.match(tutorFallback(row,'ru','example'),/The lesson starts at nine/);
 assert.match(tutorFallback(row,'en','simple'),/Use at for times/);
});
import {assignmentIsAvailable,assignmentsForStudent} from '../src/teacher-tools.js';
test('archived custom assignments are not shown or submitted',()=>{
 const user={role:'student',id:'s1',classIds:['c1']};
 const active={id:'a',classId:'c1',studentId:null,archived:false};
 const archived={id:'b',classId:'c1',studentId:null,archived:true};
 assert.equal(assignmentIsAvailable(active,user),true);
 assert.equal(assignmentIsAvailable(archived,user),false);
 assert.deepEqual(assignmentsForStudent([active,archived],'s1').map(x=>x.id),['a']);
});
