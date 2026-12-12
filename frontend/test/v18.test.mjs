import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v18,t18} from '../lib/v18.js';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
test('public page copy and legal sections exist in RU UZ EN',()=>{
 const keys=Object.keys(v18.ru).sort();for(const lang of ['ru','uz','en']){
  assert.deepEqual(Object.keys(v18[lang]).sort(),keys);
  for(const key of keys)assert.ok(t18(lang,key),lang+' '+key);
  assert.equal(v18[lang].privacySections.length,6);
  assert.equal(v18[lang].termsSections.length,6);
 }
});
test('support and registration do not expose developer instructions',()=>{
 const support=read('../components/Support.jsx'),copy=read('../lib/copy.js');
 assert.doesNotMatch(copy,/README|backend\/\.env|start the backend|запусти backend|TEACHER_INVITE_CODE/);
 assert.ok(support.includes('supportFAQ'));
 assert.ok(read('../components/AuthForm.jsx').includes("role==='teacher'"));
 assert.ok(!read('../components/AuthForm.jsx').includes('auth-divider'));
});
test('mini quiz, invite link, level and daily goal have real components and API routes',()=>{
 assert.ok(read('../components/MiniQuiz.jsx').includes('examples.map'));
 assert.ok(read('../components/PlacementCheck.jsx').includes("api('/placement/submit'"));
 assert.ok(read('../components/DailyGoal.jsx').includes("api('/goals'"));
 const server=read('../../backend/src/routes/learning.routes.js');
 for(const fragment of ['/placement','/placement/submit','/goals'])assert.ok(server.includes(fragment));
 assert.ok(read('../components/Workspace.jsx').includes('copyInviteLink'));
});
test('the individual pages have metadata and open graph image',()=>{
 for(const route of ['login','register','support','privacy','terms'])assert.ok(read(`../app/${route}/page.jsx`).includes('metadata'));
 assert.ok(read('../app/opengraph-image.jsx').includes('ImageResponse'));
});
