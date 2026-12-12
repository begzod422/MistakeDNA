import test from 'node:test';
import assert from 'node:assert/strict';
import {canViewStudentInClass,buildStudentProgress} from '../src/class-student.js';

const klass={id:'mathA',teacherId:'teacher1'};
const learner={id:'alice',role:'student',classIds:['mathA']};

test('teacher may view only currently enrolled learners in their own class',()=>{
 assert.equal(canViewStudentInClass(klass,'teacher1',learner),true);
 assert.equal(canViewStudentInClass(klass,'teacher2',learner),false);
 assert.equal(canViewStudentInClass(klass,'teacher1',{...learner,classIds:[]}),false);
 assert.equal(canViewStudentInClass(klass,'teacher1',{...learner,role:'teacher'}),false);
 assert.equal(canViewStudentInClass(null,'teacher1',learner),false);
});

test('student progress has attempts, topic overview and per-class assignments',()=>{
 const run={id:'a1',userId:'alice',createdAt:'2026-11-17T10:00:00.000Z',topic:'present-simple',score:1,total:2,assignmentId:'t1',results:[
  {topic:'present-simple',isCorrect:true},
  {topic:'present-simple',isCorrect:false,tag:'third_person',text:'Q',options:['bad','good'],selected:0,correct:1}
 ]};
 const result=buildStudentProgress([run],[{id:'t1',topic:'present-simple',title:'Basics'},{id:'t2',topic:'past-simple',title:'Past'}]);
 assert.equal(result.summary.accuracy,50);
 assert.equal(result.summary.attemptsCount,1);
 assert.equal(result.patterns[0].count,1);
 assert.equal(result.assignments[0].completed,true);
 assert.equal(result.assignments[1].completed,false);
 assert.equal(result.recentAttempts[0].score,1);
 assert.equal(Object.hasOwn(result,'email'),false);
});

test('empty profile handles first-time students',()=>{
 const p=buildStudentProgress([],[]);
 assert.equal(p.summary.accuracy,null);
 assert.equal(p.summary.lastQuizAt,null);
 assert.equal(p.recentAttempts.length,0);
});
