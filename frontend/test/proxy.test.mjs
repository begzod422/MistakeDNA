import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {proxyToBackend} from '../app/api/[...path]/route.js';

async function withFakeBackend(handler, testFn) {
  const server = http.createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const previous = process.env.MISTAKEDNA_API_URL;
  process.env.MISTAKEDNA_API_URL = `http://127.0.0.1:${server.address().port}`;
  try {await testFn()} finally {
    if(previous===undefined) delete process.env.MISTAKEDNA_API_URL;
    else process.env.MISTAKEDNA_API_URL=previous;
    server.close(); await once(server,'close');
  }
}

test('GET /api/config preserves query and JSON body',async()=>{
  await withFakeBackend((req,res)=>{
    assert.equal(req.url,'/api/config?locale=ru');
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({demo:true}));
  },async()=>{
    const req=new Request('http://localhost:3000/api/config?locale=ru');
    const rsp=await proxyToBackend(req,{params:Promise.resolve({path:['config']})});
    assert.equal(rsp.status,200);
    assert.deepEqual(await rsp.json(),{demo:true});
  });
});

test('POST login forwards request body and preserves Set-Cookie header',async()=>{
  await withFakeBackend(async(req,res)=>{
    assert.equal(req.url,'/api/auth/login');
    assert.equal(req.headers.origin,'http://localhost:3000');
    assert.equal(req.headers.cookie,'legacy=value');
    let text='';for await(const chunk of req)text+=chunk;
    assert.deepEqual(JSON.parse(text),{email:'student@demo.test',password:'demo'});
    res.setHeader('Set-Cookie','md_session=securetest; HttpOnly; SameSite=Lax; Path=/');
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({user:{role:'student'}}));
  },async()=>{
    const req=new Request('http://localhost:3000/api/auth/login',{
      method:'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3000',Cookie:'legacy=value'},
      body:JSON.stringify({email:'student@demo.test',password:'demo'}),
    });
    const rsp=await proxyToBackend(req,{params:Promise.resolve({path:['auth','login']})});
    assert.equal(rsp.status,200);
    assert.match(rsp.headers.get('set-cookie')||'',/md_session=securetest/);
    assert.equal((await rsp.json()).user.role,'student');
  });
});

test('down backend returns actionable 503 instead of opaque 500',async()=>{
  const old=process.env.MISTAKEDNA_API_URL;
  process.env.MISTAKEDNA_API_URL='http://127.0.0.1:1';
  try{
    const rsp=await proxyToBackend(new Request('http://localhost:3000/api/config'),{params:Promise.resolve({path:['config']})});
    assert.equal(rsp.status,503);
    assert.deepEqual(await rsp.json(),{error:'API_UNAVAILABLE'});
  } finally {
    if(old===undefined)delete process.env.MISTAKEDNA_API_URL;
    else process.env.MISTAKEDNA_API_URL=old;
  }
});
