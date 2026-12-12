import test from 'node:test';
import assert from 'node:assert/strict';
import {v17Keys,v17Languages,t17} from '../lib/v17.js';
test('v17 languages have same keys and nonempty labels',()=>{for(const locale of ['en','uz']){assert.deepEqual(Object.keys(v17Languages[locale]).sort(),v17Keys.slice().sort());for(const k of v17Keys)assert.ok(v17Languages[locale][k]?.trim(),locale+':'+k)}});
test('v17 labels are translated and do not fall back to keys',()=>{for(const locale of ['ru','uz','en'])assert.notEqual(t17(locale,'exam'),'exam')});
import {printClassReport,printStudentReport} from '../lib/v17-print.js';
test('v17 print reports escape user content and include real topic statistics',()=>{
 let html='';const old=globalThis.window;const oldTimer=globalThis.setTimeout;
 globalThis.window={open:()=>({document:{open(){},write(v){html=v},close(){}},focus(){},print(){}}),alert(){throw Error('Unexpected popup') }};
 globalThis.setTimeout=()=>0;
 try{
   printClassReport({class:{name:'<script>alert(1)</script>'},students:[{name:'Alice',attemptsCount:2,accuracy:70}],topicHeatmap:[{key:'articles',total:8,accuracy:50}]},'ru');
   assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
   assert.ok(html.includes('articles'));
   assert.ok(!html.includes('<script>'));
   printStudentReport({student:{name:'Test'},class:{name:'A'},progress:{summary:{accuracy:50,totalAnswers:5,attemptsCount:2},topics:[{key:'articles',total:5,accuracy:50}],recentAttempts:[],recommendations:[{topic:'articles'}]}},'uz');
   assert.ok(html.includes('articles'));
 }finally{globalThis.window=old;globalThis.setTimeout=oldTimer}
});
