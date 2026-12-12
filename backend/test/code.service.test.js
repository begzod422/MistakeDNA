import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeStore,store} from '../src/storage.js';
import {issueCode,checkCode,isCodeFormat} from '../src/services/code.service.js';
import {codeEmail} from '../src/services/mail-templates.js';

await initializeStore();
const makeUser=async()=>{const user={id:'code-'+Math.random().toString(16).slice(2),name:'Ann',email:`a${Math.random().toString(16).slice(2)}@t.t`,role:'student',classIds:[]};await store.insert('users',user);return user;};

test('code is 6 digits, stored only as a hash, and works once per request',async()=>{
  const user=await makeUser();const {code}=await issueCode(user,'reset');
  assert.match(code,/^\d{6}$/);
  const saved=await store.byId('users',user.id);
  assert.ok(!JSON.stringify(saved.passwordReset).includes(code));
  assert.equal(await checkCode(saved,'verify',code),'invalid'); // a reset code never works as a verification code
  assert.equal(await checkCode(saved,'reset',code),'ok');
});
test('resend cooldown blocks a second code within a minute',async()=>{
  const user=await makeUser();assert.ok((await issueCode(user,'verify')).code);
  const again=await issueCode(user,'verify');assert.equal(again.code,undefined);assert.ok(again.wait>0&&again.wait<=60);
});
test('five wrong guesses lock the code, even for the right one afterwards',async()=>{
  const user=await makeUser();const {code}=await issueCode(user,'reset');
  const wrong=code==='000000'?'111111':'000000';
  const results=[];for(let i=0;i<5;i++)results.push(await checkCode(await store.byId('users',user.id),'reset',wrong));
  assert.deepEqual(results,['invalid','invalid','invalid','invalid','locked']);
  assert.equal(await checkCode(await store.byId('users',user.id),'reset',code),'locked');
});
test('expired codes are rejected',async()=>{
  const user=await makeUser();const {code}=await issueCode(user,'verify');
  const saved=await store.byId('users',user.id);
  await store.update('users',user.id,{emailVerification:{...saved.emailVerification,expiresAt:Date.now()-1}});
  assert.equal(await checkCode(await store.byId('users',user.id),'verify',code),'expired');
});
test('code format and email templates (all languages, HTML-escaped name)',()=>{
  assert.equal(isCodeFormat('123456'),true);assert.equal(isCodeFormat('12345'),false);assert.equal(isCodeFormat('12345a'),false);assert.equal(isCodeFormat(123456),false);
  for(const locale of ['ru','uz','en'])for(const kind of ['verify','reset']){
    const m=codeEmail({kind,locale,name:'<b>Ann</b>',code:'424242'});
    assert.ok(m.subject.includes('424242')&&m.text.includes('424242')&&m.html.includes('424242'));
    assert.ok(!m.html.includes('<b>Ann</b>')&&m.html.includes('&lt;b&gt;'));
  }
});
