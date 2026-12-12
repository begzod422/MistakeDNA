import test from 'node:test';
import assert from 'node:assert/strict';
import {placementBank,publicPlacement,gradePlacement,studyActivity,dayKey,dueForStudent,LEVELS} from '../src/v18-tools.js';
import {validateRegistration} from '../src/registration.js';
test('24 placement questions cover every level without revealing answers',()=>{
 assert.equal(placementBank.length,24);
 assert.deepEqual([...new Set(placementBank.map(x=>x.level))],LEVELS);
 for(const q of publicPlacement()){assert.ok(!('correct' in q));assert.equal(q.options.length,4)}
});
test('placement grade is deterministic and validates exact question set',()=>{
 const answers=placementBank.map(q=>({id:q.id,selected:q.correct}));
 assert.deepEqual(gradePlacement(answers).levels.map(x=>x.correct),[4,4,4,4,4,4]);
 assert.equal(gradePlacement(answers).estimatedLevel,'C2');
 assert.equal(gradePlacement(answers.slice(1)),null);
 assert.equal(gradePlacement([...answers.slice(1),answers[1]]),null);
 assert.equal(gradePlacement([...answers.slice(1),{id:'unrecognized',selected:0}]),null);
 assert.equal(gradePlacement(answers.map(q=>({...q,selected:7}))),null);
});
test('low answers indicate A1 without pretending to certify a level',()=>{
 const invalid=placementBank.map(q=>({id:q.id,selected:(q.correct+1)%4}));
 const r=gradePlacement(invalid);assert.equal(r.estimatedLevel,'A1');assert.equal(r.score,0);
});
test('activity uses Tashkent calendar and counts only completed answers',()=>{
 assert.equal(dayKey('2026-11-20T20:00:00Z'),'2026-11-21');
 const attempts=[{createdAt:'2026-11-22T21:00:00Z',results:[{},{}]},{createdAt:'2026-11-21T21:00:00Z',results:[{}]}];
 const a=studyActivity(attempts,5,new Date('2026-11-23T10:00:00Z'));
 assert.equal(a.todayAnswers,2);assert.equal(a.streak,2);assert.equal(a.target,5);
});
test('reminders ignore unrelated classes and completed assignments',()=>{
 const now=Date.parse('2026-11-23T10:00:00Z');const user={id:'a',classIds:['g1']};
 const assignments=[{id:'a1',classId:'g1',dueAt:new Date(now+3600000).toISOString()},{id:'a2',classId:'g2',dueAt:new Date(now+3600000).toISOString()},{id:'a3',classId:'g1',studentId:'b',dueAt:new Date(now+3600000).toISOString()}];
 const x=dueForStudent(user,assignments,[],[],now);assert.deepEqual(x.upcoming.map(a=>a.id),['a1']);
 const y=dueForStudent(user,assignments,[{userId:'a',assignmentId:'a1'}],[],now);assert.equal(y.upcoming.length,0);
});
test('new student still needs no teacher invite code',()=>{
 const result=validateRegistration({name:'Test Student',email:'newstudent2026@example.org',password:'goodPassword123',locale:'ru'});
 assert.equal(result.value.role,'student');
});
