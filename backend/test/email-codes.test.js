// Full HTTP flow: register -> code by email -> verify -> forgot password -> reset. Isolated temp storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
const serverFile=fileURLToPath(new URL('../src/server.js',import.meta.url));
async function freePort(){const srv=net.createServer();await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;await new Promise(r=>srv.close(r));return port}
async function start(cwd,port){
 const env={...process.env,PORT:String(port),NODE_ENV:'development',MONGO_URI:'',JWT_SECRET:randomBytes(36).toString('hex'),SEED_DEMO:'false',TELEGRAM_BOT_TOKEN:'',FRONTEND_URL:'http://localhost:3000',SMTP_HOST:'',EMAIL_VERIFICATION:'on'};
 const child=spawn(process.execPath,[serverFile],{cwd,env,stdio:['ignore','pipe','pipe']});const state={logs:''};
 child.stdout.on('data',b=>state.logs+=String(b));child.stderr.on('data',b=>state.logs+=String(b));
 const url=`http://127.0.0.1:${port}`;
 for(let i=0;i<200;i++){if(child.exitCode!==null)throw Error('API stopped: '+state.logs.slice(-800));try{const r=await fetch(url+'/api/health');if(r.ok)return {child,url,state}}catch{}await new Promise(r=>setTimeout(r,80))}
 child.kill();throw Error('Timed out: '+state.logs.slice(-800));
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// The dev mailer prints the message, so the code can be read from the server log.
async function lastCodeFor(state,email){
 for(let i=0;i<50;i++){
  const found=[...state.logs.matchAll(/To: (\S+)\n\s+(.*)\n\s+Hi [^\n]*,?\n[\s\S]*?\n\s+(\d{6})\n/g)].filter(m=>m[1]===email).pop()||[...state.logs.matchAll(/To: (\S+)[\s\S]*?\b(\d{6})\b/g)].filter(m=>m[1]===email).pop();
  if(found)return found[found.length-1];await wait(60);
 }
 throw Error('No code printed for '+email+'\n'+state.logs.slice(-600));
}
test('sign-up code and password reset by email',{timeout:60000},async t=>{
 try{await import('express')}catch{t.skip('dependencies unavailable');return}
 const cwd=await mkdtemp(path.join(tmpdir(),'mistakedna-mail-'));let run=null;
 try{
  run=await start(cwd,await freePort());
  const post=(p,body,cookie)=>fetch(run.url+'/api'+p,{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost:3000',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
  const email=`mail-${randomBytes(4).toString('hex')}@example.test`,password='FirstPass_2026';
  // 1. sign-up sends a code and does NOT sign the user in
  let r=await post('/auth/register',{name:'Mail Tester',email,password,role:'student',locale:'en',acceptTerms:true});
  assert.equal(r.status,202);assert.equal((await r.json()).verificationRequired,true);assert.equal(r.headers.get('set-cookie'),null);
  // 2. correct password but unverified: still blocked
  r=await post('/auth/login',{email,password});assert.equal(r.status,403);assert.equal((await r.json()).error,'Email not verified');
  // 3. wrong then right code
  const code=await lastCodeFor(run.state,email);
  r=await post('/auth/verify-email',{email,code:code==='000000'?'111111':'000000'});assert.equal(r.status,400);
  r=await post('/auth/verify-email',{email,code});assert.equal(r.status,200);
  const cookies=r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.match(cookies,/md_access=/);
  const refreshCookie=cookies.split('; ').find(c=>c.startsWith('md_refresh='));
  assert.equal((await post('/auth/verify-email',{email,code})).status,400); // already verified, code is spent
  // 4. forgot password never reveals whether the address exists
  r=await post('/auth/forgot-password',{email:'nobody@example.test'});assert.deepEqual(await r.json(),{ok:true});
  r=await post('/auth/forgot-password',{email});assert.deepEqual(await r.json(),{ok:true});
  await wait(300);
  const resetCode=await lastCodeFor(run.state,email);
  // 5. reset: bad code, weak password, then success
  r=await post('/auth/reset-password',{email,code:resetCode==='000000'?'111111':'000000',password:'BrandNew_Pass9'});assert.equal(r.status,400);
  r=await post('/auth/reset-password',{email,code:resetCode,password:'12345678'});assert.equal(r.status,400);
  r=await post('/auth/reset-password',{email,code:resetCode,password:'BrandNew_Pass9'});assert.equal(r.status,200);
  assert.equal((await post('/auth/reset-password',{email,code:resetCode,password:'Another_Pass9'})).status,400); // single use
  // 6. old password and old sessions are dead, new password works
  assert.equal((await post('/auth/login',{email,password})).status,401);
  assert.equal((await post('/auth/refresh',{},refreshCookie)).status,401);
  assert.equal((await post('/auth/login',{email,password:'BrandNew_Pass9'})).status,200);
  // 7. the unknown address never received anything
  assert.ok(!run.state.logs.includes('To: nobody@example.test'));
 }finally{if(run&&run.child.exitCode===null)run.child.kill();await rm(cwd,{recursive:true,force:true})}
});
