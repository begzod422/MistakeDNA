import test from 'node:test';
import assert from 'node:assert/strict';
import {assignmentsForStudent,assignmentIsAvailable,validatedNote,notesForStudent,progressAchievements} from '../src/teacher-tools.js';

const myClass={classIds:['c1'],id:'u1',role:'student'};
test('class and personal assignments are scoped to learner',()=>{
 const all=[{id:'all',classId:'c1'}, {id:'mine',classId:'c1',studentId:'u1'}, {id:'other',classId:'c1',studentId:'u2'}];
 assert.deepEqual(assignmentsForStudent(all,'u1').map(x=>x.id),['all','mine']);
 assert.ok(assignmentIsAvailable(all[0],myClass));
 assert.ok(assignmentIsAvailable(all[1],myClass));
 assert.equal(assignmentIsAvailable(all[2],myClass),false);
 assert.equal(assignmentIsAvailable(all[1],{...myClass,classIds:[]}),false);
 assert.equal(assignmentIsAvailable(all[1],{...myClass,role:'teacher'}),false);
});
test('teacher feedback is validated and scoped by membership',()=>{
 assert.equal(validatedNote('  Great improvement  '),'Great improvement');
 assert.equal(validatedNote('x'),null);
 assert.equal(validatedNote('a'.repeat(601)),null);
 assert.equal(validatedNote({message:'test'}),null);
 const notes=[{id:'1',studentId:'u1',classId:'c1',createdAt:'2026-01-02'},
 {id:'2',studentId:'u1',classId:'c2',createdAt:'2026-01-03'},
 {id:'3',studentId:'u2',classId:'c1',createdAt:'2026-01-04'}];
 assert.deepEqual(notesForStudent(notes,'u1',['c1']).map(n=>n.id),['1']);
 assert.deepEqual(notesForStudent(notes,'u1',[]),[]);
});
test('achievements are derived from observed attempts, not hardcoded percentages',()=>{
 assert.deepEqual(progressAchievements({attemptsCount:0,topics:[],comparisons:[]}),[]);
 assert.deepEqual(progressAchievements({attemptsCount:5,topics:[{total:4,accuracy:84}],comparisons:[{delta:12}]}),['firstTest','fiveTests','strongTopic','improved']);
 assert.deepEqual(progressAchievements({attemptsCount:1,topics:[{total:2,accuracy:100}],comparisons:[]}),['firstTest']);
});
test('class report tracks correct eligible count for individual tasks',async()=>{
 const {summarizeClass}=await import('../src/analytics.js');
 const users=[{id:'u1',name:'Alice'}, {id:'u2',name:'Bob'}];
 const assignments=[{id:'one',classId:'c1',studentId:'u1',topic:'past-simple',title:'Alice only'}, {id:'all',classId:'c1',topic:'present-simple',title:'Everyone'}];
 const result=summarizeClass(users,[],assignments);
 assert.equal(result.assignments[0].eligibleStudents,1);
 assert.equal(result.assignments[0].assignedTo,'u1');
 assert.equal(result.assignments[1].eligibleStudents,2);
});
