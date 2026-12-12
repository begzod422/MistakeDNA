// Opt-in proof that a newly created account can log in and survive a server restart.
// Uses an isolated temporary directory. It never accesses the user's .env or MongoDB.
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
 const env={...process.env,PORT:String(port),NODE_ENV:'development',EMAIL_VERIFICATION:'off',MONGO_URI:'',JWT_SECRET:randomBytes(36).toString('hex'),SEED_DEMO:'false',TELEGRAM_BOT_TOKEN:'',FRONTEND_URL:'http://localhost:3000'};
 const child=spawn(process.execPath,[serverFile],{cwd,env,stdio:['ignore','pipe','pipe']});let logs='';
 child.stdout.on('data',buf=>logs+=String(buf));child.stderr.on('data',buf=>logs+=String(buf));
 const url=`http://127.0.0.1:${port}`;
 for(let i=0;i<200;i++){
  if(child.exitCode!==null)throw Error('API process stopped: '+logs.slice(-800));
  try{const r=await fetch(url+'/api/health');if(r.ok)return {child,url}}catch{}
  await new Promise(r=>setTimeout(r,80));
 }
 child.kill();throw Error('Timed out starting test backend: '+logs.slice(-800));
}
async function stop(child){if(child.exitCode===null){child.kill();await new Promise(resolve=>{const tm=setTimeout(resolve,2000);child.once('exit',()=>{clearTimeout(tm);resolve()})})}}
test('actual API registration, session and local persistence without touching user data', {timeout:45000},async t=>{
 try{await import('express');await import('mongoose')}catch{t.skip('API dependencies unavailable here; run npm install then npm test on the project computer');return}
 const cwd=await mkdtemp(path.join(tmpdir(),'mistakedna-test-'));
 let running=null;
 try{
  const port=await freePort();running=await start(cwd,port);
  const email=`qa-${randomBytes(5).toString('hex')}@example.test`;
  const response=await fetch(running.url+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost:3000'},body:JSON.stringify({name:'QA Student',email,password:'TestOnly_1234567',role:'student',locale:'ru'})});
  assert.equal(response.status,200,await response.text());
  const cookie=response.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
  const me=await fetch(running.url+'/api/auth/me',{headers:{cookie}});assert.equal(me.status,200);
  const body=await me.json();assert.equal(body.user.email,email);
  await stop(running.child);running=null;
  running=await start(cwd,port);
  const login=await fetch(running.url+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost:3000'},body:JSON.stringify({email,password:'TestOnly_1234567'})});
  assert.equal(login.status,200);
  const signed=await login.json();assert.equal(signed.user.role,'student');
 }finally{if(running)await stop(running.child);await rm(cwd,{recursive:true,force:true})}
});
