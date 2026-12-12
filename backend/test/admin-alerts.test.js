import test from 'node:test';
import assert from 'node:assert/strict';
import {notifyAdminRegistration,registrationAlertText} from '../src/admin-alerts.js';

test('registration notification is opt-in through configured Telegram bot',async()=>{
 assert.deepEqual(await notifyAdminRegistration('student',{token:'',chatId:''}),{sent:false,reason:'not_configured'});
});

test('registration message contains role and date, not user contact info',()=>{
 const msg=registrationAlertText('teacher',new Date('2026-11-18T08:00:00Z'));
 assert.match(msg,/Преподаватель/);
 assert.match(msg,/2026-11-18 08:00/);
 assert.doesNotMatch(msg,/@|email|password/);
});

test('configured alert delivers one Telegram sendMessage request',async()=>{
 let called=0;
 const result=await notifyAdminRegistration('student',{token:'abc',chatId:'123',enabled:true,fetcher:async(url,init)=>{
  called++;
  assert.equal(url,'https://api.telegram.org/botabc/sendMessage');
  assert.equal(init.method,'POST');
  const body=JSON.parse(init.body);
  assert.equal(body.chat_id,'123');
  assert.match(body.text,/Ученик/);
  return {ok:true,json:async()=>({ok:true})};
 }});
 assert.equal(called,1);
 assert.deepEqual(result,{sent:true});
});
