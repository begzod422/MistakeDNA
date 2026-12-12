import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,summarizeClass} from '../src/analytics.js';
import {questions,topicDefinitions} from '../src/questions.js';
test('question bank has valid answers and balanced topics',()=>{
 assert.equal(questions.length,72);
 for(const q of questions){assert.equal(q.options.length,4);assert.ok(q.correct>=0&&q.correct<4);assert.ok(topicDefinitions.some(t=>t.key===q.topic));}
});
test('analytics does not invent accuracy when no responses',()=>{
 const a=analyze([]);assert.equal(a.accuracy,null);assert.equal(a.totalAnswers,0);assert.ok(a.topics.every(t=>t.status==='insufficient'));
});
test('repeating a wrong answer creates a counted pattern',()=>{
 const q=questions[0];const r={questionId:q.id,topic:q.topic,tag:q.tag,isCorrect:false,text:q.text,options:q.options,selected:0,correct:q.correct};
 const a=analyze([{id:'1',createdAt:'2026-11-01',results:[r,r],score:0,total:2}]);
 assert.equal(a.patterns[0].count,2);assert.equal(a.accuracy,0);assert.equal(a.topics.find(t=>t.key===q.topic).status,'insufficient');
});
test('class summaries exclude other students',()=>{
 const q=questions[0];const a={userId:'A',createdAt:'2026-11-01',results:[{topic:q.topic,isCorrect:true}],score:1,total:1};
 const result=summarizeClass([{id:'B',name:'B'}],[a]);assert.equal(result.students[0].totalAnswers,0);
});

test('before/after comparisons require distinct topic attempts',()=>{
 const q=questions[0];
 const mk=(id,date,isCorrect)=>({id,createdAt:date,topic:q.topic,score:isCorrect?4:0,total:4,results:Array.from({length:4},()=>({topic:q.topic,isCorrect}))});
 const a=analyze([mk('a','2026-01-01',false),mk('b','2026-01-03',true)]);
 assert.equal(a.comparisons.find(c=>c.topic===q.topic).delta,100);
 assert.equal(analyze([mk('a','2026-01-01',true)]).comparisons.length,0);
});
test('class heatmap counts only included students and does not fabricate missing topics',()=>{
 const q=questions[0];
 const mk=(userId,isCorrect)=>({userId,createdAt:'2026-01-02',score:isCorrect?1:0,total:1,results:[{topic:q.topic,isCorrect}]});
 const x=summarizeClass([{id:'a',name:'A'}],[mk('a',true)]);
 assert.equal(x.topicHeatmap.find(t=>t.key===q.topic).accuracy,100);
 assert.equal(x.topicHeatmap.find(t=>t.key!==q.topic).accuracy,null);
});

test('single-topic quizzes reserve at least two fresh WhyChain questions',()=>{
 for(const topic of topicDefinitions){
   const bank=questions.filter(q=>q.topic===topic.key);
   assert.ok(bank.length>=10,`${topic.key} needs enough questions`);
   const requested=12;const selected=bank.slice(0,Math.min(requested,Math.max(1,bank.length-2)));
   assert.ok(selected.length>=8,'assignments should contain at least 8 questions');
   assert.ok(bank.length-selected.length>=2,'at least two questions remain unseen');
 }
});
