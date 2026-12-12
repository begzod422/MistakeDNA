import test from 'node:test';
import assert from 'node:assert/strict';
import {connectMongoWithDnsFallback,isMongoSrvDnsError,mongoConnectionHint,FALLBACK_DNS_SERVERS} from '../src/mongo-dns.js';
import {normalizeFrontendOrigin,connectionState} from '../src/runtime-config.js';

const url = 'mongodb+srv://example.net/db';
const dnsError = Object.assign(new Error('querySrv ECONNREFUSED _mongodb._tcp.example.net'),{code:'ECONNREFUSED'});

test('Atlas SRV DNS errors distinguished from credentials and non-SRV errors',()=>{
 assert.equal(isMongoSrvDnsError(dnsError,url),true);
 assert.equal(isMongoSrvDnsError(dnsError,'mongodb://example.net/db'),false);
 assert.equal(isMongoSrvDnsError(new Error('bad auth : authentication failed'),url),false);
 assert.equal(isMongoSrvDnsError(new Error('IP not whitelisted'),url),false);
 assert.match(mongoConnectionHint(dnsError),/DNS SRV/);
});
test('successful default DNS connection does not change server configuration',async()=>{
 let changed=false;
 const result=await connectMongoWithDnsFallback(url,{connect:async()=> 'connected',resolver:{getServers:()=>['system'],setServers:()=>{changed=true;}}});
 assert.equal(result,'connected'); assert.equal(changed,false);
});
test('SRV ECONNREFUSED triggers exactly one retry using alternate resolvers',async()=>{
 let connects=0,disconnected=0,servers=['10.0.0.1'];
 const result=await connectMongoWithDnsFallback(url,{connect:async()=>{if(++connects===1)throw dnsError;return 'connected';},disconnect:async()=>{disconnected++},resolver:{getServers:()=>[...servers],setServers:list=>{servers=[...list]}},log:{warn(){},info(){}}});
 assert.equal(result,'connected');assert.equal(connects,2);assert.equal(disconnected,1);assert.deepEqual(servers,FALLBACK_DNS_SERVERS);
});
test('retry failure restores user DNS settings and never retries an invalid password',async()=>{
 let servers=['192.0.2.1'];
 await assert.rejects(()=>connectMongoWithDnsFallback(url,{connect:async()=>{throw dnsError},resolver:{getServers:()=>[...servers],setServers:list=>{servers=[...list]}},log:{warn(){},info(){}}}),/querySrv/);
 assert.deepEqual(servers,['192.0.2.1']);
 let calls=0;
 await assert.rejects(()=>connectMongoWithDnsFallback(url,{connect:async()=>{calls++;throw new Error('bad auth : authentication failed')}}),/authentication failed/);
 assert.equal(calls,1);
});
test('Render FRONTEND_URL accepts whitespace and trailing slash without CORS mismatch',()=>{
 assert.equal(normalizeFrontendOrigin(' https://mistakedna.vercel.app/ '),'https://mistakedna.vercel.app');
 assert.equal(normalizeFrontendOrigin(undefined),'http://localhost:3000');
 assert.throws(()=>normalizeFrontendOrigin('mistakedna.vercel.app'),/FRONTEND_URL/);
});
test('health endpoint distinguishes local, MongoDB, and PostgreSQL storage',()=>{
 assert.deepEqual(connectionState(false,0),{ok:true,storage:'local'});
 assert.deepEqual(connectionState(true,1),{ok:true,storage:'mongodb'});
 assert.deepEqual(connectionState(true,0),{ok:false,storage:'mongodb'});
 assert.deepEqual(connectionState('postgresql',true),{ok:true,storage:'postgresql'});
 assert.deepEqual(connectionState('postgresql',false),{ok:false,storage:'postgresql'});
});

import {allowedOrigins,isAllowedOrigin} from '../src/runtime-config.js';
test('origin check accepts loopback aliases in development only',()=>{
  const list=allowedOrigins('http://localhost:3000');
  assert.equal(isAllowedOrigin('http://127.0.0.1:3000',list,false),true);
  assert.equal(isAllowedOrigin('http://127.0.0.1:3000',list,true),false);
  assert.equal(isAllowedOrigin('https://evil.example',list,false),false);
  assert.equal(isAllowedOrigin(undefined,list,true),true);
  assert.deepEqual(allowedOrigins('https://a.com, https://b.com/'),['https://a.com','https://b.com']);
});
