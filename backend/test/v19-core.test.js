import test from 'node:test';
import assert from 'node:assert/strict';
import {errorPassport,detectiveResult,writingFeedback,speakingPrompts,planFromClass,questionQuality,weakGroups,courseProgress,weeklyDigest,isoWeek} from '../src/v19-core.js';
import {weeklyWindow} from '../src/v19-weekly.js';
const at='2026-11-20T09:00:00.000Z';
const row=(q,correct,tag='articles',confidence)=>({questionId:q,topic:'articles',tag,isCorrect:correct,confidence});
test('error passport tracks errors from observed attempts, excludes other learners',()=>{
 const result=errorPassport([
  {createdAt:'2026-11-10T10:00:00Z',results:[row('q1',false,'article_a','sure')]},
  {createdAt:'2026-11-11T10:00:00Z',results:[row('q2',false,'article_a','guess')]},
  {createdAt:'2026-11-12T10:00:00Z',results:[row('q3',true,'article_a')]},
 ]);
 assert.equal(result[0].wrong,2);assert.equal(result[0].confidentWrong,1);assert.ok(result[0].correctAfter>=1);
 assert.equal(result[0].status,'practice');
});
test('detector never infers certainty and validates complete distinct answers',()=>{
 const q=[{id:'a',correct:1,options:['a','b','c','d']},{id:'b',correct:2,options:['a','b','c','d']}];
 assert.equal(detectiveResult({isCorrect:false},q,[{questionId:'a',selected:1},{questionId:'b',selected:2}]).signal,'possibly_inattention');
 assert.equal(detectiveResult({isCorrect:false},q,[{questionId:'a',selected:0},{questionId:'b',selected:0}]).signal,'consistent_gap');
 assert.equal(detectiveResult({isCorrect:false},q,[{questionId:'a',selected:1},{questionId:'b',selected:0}]).signal,'mixed_evidence');
 assert.equal(detectiveResult({isCorrect:false},q,[{questionId:'a',selected:1},{questionId:'a',selected:2}]),null);
 assert.equal(detectiveResult({isCorrect:true},q,[{questionId:'a',selected:1},{questionId:'b',selected:2}]),null);
});
test('speaking prompts are finite and writing rule feedback has honest limits',()=>{
 assert.equal(speakingPrompts.length,3);
 const f=writingFeedback('i go to home');assert.ok(f.issues.some(i=>i.code==='capital_i'));assert.ok(f.issues.some(i=>i.code==='go_home'));
 assert.equal(f.limited,true);assert.equal(writingFeedback('a'),null);
 assert.equal(writingFeedback('x'.repeat(3001)),null);
});
test('lesson plan honors data threshold, provides timed steps',()=>{
 const empty=planFromClass([{key:'articles',total:1,accuracy:0}],'ru');assert.equal(empty.reason,'insufficient_data');assert.equal(empty.steps.length,4);
 const plan=planFromClass([{key:'articles',total:10,accuracy:30},{key:'verbs',total:8,accuracy:80}],'en');assert.equal(plan.topic,'articles');assert.equal(plan.sampleSize,10);
});
test('question-quality flags only with reports or enough wrong answers',()=>{
 const t={questions:[{id:'q1',text:'Question one'},{id:'q2',text:'Question two'}]};
 const attempts=[...Array(5)].map((_,i)=>({results:[{questionId:'q1',isCorrect:false},{questionId:'q2',isCorrect:i>2}]}));
 const quality=questionQuality(t,attempts,[{questionId:'q2'}]);assert.equal(quality[0].flagged,true);assert.equal(quality[1].reports,1);
 assert.equal(questionQuality(t,[],[])[0].wrongRate,null);
});
test('smart groups do not include learners with missing evidence',()=>{
 const students=[{id:'a',name:'A'},{id:'b',name:'B'}];const attempts=[{userId:'a',results:[row('1',false),row('2',true),row('3',false)]},{userId:'b',results:[row('4',false)]}];
 const groups=weakGroups(students,attempts,['articles']);assert.deepEqual(groups[0].students.map(s=>s.id),['a']);
});
test('course progress based on actual attempt timestamp and threshold',()=>{
 const course={createdAt:'2026-11-10T00:00:00Z',modules:[{title:'Articles',topic:'articles'}]};
 assert.equal(courseProgress(course,[{createdAt:'2026-11-20T00:00:00Z',score:9,total:10,results:[row('q',true)]}])[0].completed,true);
 assert.equal(courseProgress(course,[{createdAt:'2026-11-01T00:00:00Z',score:9,total:10,results:[row('q',true)]}])[0].completed,false);
});
test('weekly digest counts only this learner and only last 7 days',()=>{
 const now=Date.parse(at),data=weeklyDigest({id:'a'},[{userId:'a',createdAt:'2026-11-19T09:00:00Z',score:6,total:10,results:[row('q1',false)]},{userId:'b',createdAt:'2026-11-19T09:00:00Z',score:10,total:10},{userId:'a',createdAt:'2026-10-01T09:00:00Z',score:10,total:10}],now);
 assert.deepEqual(data,{attempts:1,answered:10,correct:6,topics:1});
});
test('weekly scheduler fires only Monday morning Tashkent',()=>{
 assert.equal(weeklyWindow(Date.parse('2026-11-30T04:10:00Z')),true);
 assert.equal(weeklyWindow(Date.parse('2026-11-29T04:10:00Z')),false);
 assert.match(isoWeek(Date.parse('2026-11-30T05:00:00Z')),/2026-W\d{2}/);
});
