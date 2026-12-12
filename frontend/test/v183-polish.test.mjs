import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {importTeacherQuestions,csvExpectedHeader} from '../lib/teacher-import.js';
import {examDraftKey,readExamDraft,saveExamDraft,clearExamDraft,sanitizeDraft} from '../lib/exam-draft.js';
import {t18,v18Locales} from '../lib/v18.js';
const read = p=>readFileSync(new URL(p,import.meta.url),'utf8');

test('CSV parser imports all four sample questions and zero-based correct index',()=>{
 const sample=read('../public/examples/test-import-template.csv');
 const questions=importTeacherQuestions(sample);
 assert.equal(questions.length,4);
 assert.equal(questions[0].correct,1);
 assert.equal(questions[2].correct,2);
});
test('CSV handles multiline quoted and escaped fields',()=>{
 const header=csvExpectedHeader+'\r\n';
 const item='"A question with ""quotes"" and, a comma?",A,B,C,D,3,"Explained\nwith a new line"';
 const result=importTeacherQuestions(header+Array(4).fill(item).join('\r\n'));
 assert.equal(result[0].text,'A question with "quotes" and, a comma?');
 assert.equal(result[0].explanation,'Explained\nwith a new line');
});
test('CSV validation rejects invalid columns / invalid correct index / short lists',()=>{
 assert.throws(()=>importTeacherQuestions('wrong,header\nHello world'),{code:'INVALID_COLUMNS'});
 const header=csvExpectedHeader+'\n';
 const row='An English question?,a,b,c,d,5,Some rule';
 assert.throws(()=>importTeacherQuestions(header+Array(4).fill(row).join('\n')),{code:'INVALID_CORRECT'});
 assert.throws(()=>importTeacherQuestions(header+Array(3).fill(row).join('\n')),{code:'INVALID_COUNT'});
});
test('exam drafts restore valid answers only and clear on completion',()=>{
 const mem=new Map();const store={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)||null,removeItem:k=>mem.delete(k)};
 const id='exam-unique';
 assert.equal(saveExamDraft(store,id,{q1:2,q2:9,unrelated:1}),true);
 assert.equal(mem.has(examDraftKey(id)),true);
 const questions=[{id:'q1',options:['a','b','c']},{id:'q2',options:['a','b','c']}];
 assert.deepEqual(readExamDraft(store,id,questions,new Date(Date.now()+60_000).toISOString()),{q1:2});
 clearExamDraft(store,id);
 assert.deepEqual(readExamDraft(store,id,questions),{});
 assert.deepEqual(sanitizeDraft({q1:'2',q2:-1},questions),{});
});
test('expired exam draft is not restored',()=>{
 const mem=new Map();const store={setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)||null,removeItem:k=>mem.delete(k)};
 saveExamDraft(store,'old',{q:1});
 assert.deepEqual(readExamDraft(store,'old',[{id:'q',options:['a','b']}],new Date(Date.now()-1000).toISOString()),{});
 assert.equal(mem.size,0);
});
test('new landing labels are translated in all interface languages',()=>{
 for(const locale of v18Locales){
  for(const key of ['miniTitle','miniLabel','miniRight','miniReady','miniPracticeTip','examDraftSaved','csvImport','csvImported','csvInvalidColumns']){
   assert.equal(typeof t18(locale,key),'string');
   assert.notEqual(t18(locale,key),key);
  }
 }
});
test('landing layout has compact gap, 404 and loading state',()=>{
 const css=read('../app/globals.css');
 assert.match(css,/\.site-home \.feature-section\{padding-bottom:34px\}/);
 assert.match(css,/\.site-home \.mini-section\{padding-top:46px/);
 assert.match(read('../app/not-found.jsx'),/404/);
 assert.match(read('../app/loading.jsx'),/mdna-skeleton/);
});
