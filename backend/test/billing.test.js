import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerBilling} from '../src/billing.js';

function harness(){
 const rows={};const routes=new Map();
 const store={
  async all(name){return [...(rows[name]||[])];},
  async byId(name,id){return (rows[name]||[]).find(x=>x.id===id)||null;},
  async insert(name,doc){(rows[name]||=[]).push({...doc});return doc;},
  async update(name,id,patch){const item=(rows[name]||[]).find(x=>x.id===id);if(!item)return null;Object.assign(item,patch);return {...item};}
 };
 const app={get(path,...handlers){routes.set(`GET ${path}`,handlers);},post(path,...handlers){routes.set(`POST ${path}`,handlers);},patch(path,...handlers){routes.set(`PATCH ${path}`,handlers);}};
 const billing=registerBilling(app,{store,requireUser:(req,res,next)=>next(),production:false});
 return {rows,routes,store,billing};
}
function response(){return {statusCode:200,body:null,status(code){this.statusCode=code;return this;},json(data){this.body=data;return this;}};}

test('billing seeds Free, Premium, Pro and Elite plans without overwriting existing plans',async()=>{
 const h=harness(),res=response(),handlers=h.routes.get('GET /api/billing/plans');
 await handlers[0]({},res,()=>{});
 assert.equal(res.statusCode,200);
 assert.deepEqual(res.body.plans.map(x=>x.code),['free','premium','pro','elite']);
 assert.equal(res.body.plans[0].price,0);
 assert.equal(res.body.plans[1].price,29000);
 h.rows.plans[0].name='Custom Free';
 const res2=response();await handlers[0]({},res2,()=>{});
 assert.equal(res2.body.plans[0].name,'Custom Free');
});

test('Free plan answer quota is enforced over a rolling 30-day window',async()=>{
 const h=harness();
 for(let i=0;i<10;i++)await h.store.insert('attempts',{id:String(i),userId:'u1',total:10,createdAt:new Date().toISOString()});
 const result=await h.billing.checkAnswerQuota('u1',1);
 assert.equal(result.allowed,false);assert.equal(result.used,100);assert.equal(result.limit,100);assert.equal(result.plan,'Free');
});

test('additive PostgreSQL migration creates only new billing/admin tables',()=>{
 const sql=fs.readFileSync(new URL('../migrations/postgres/002_billing_admin_additive.sql',import.meta.url),'utf8');
 for(const name of ['plans','subscriptions','payments','payment_receipts','notifications','moderation_logs','admin_audit_logs','billing_usage'])assert.match(sql,new RegExp(`CREATE TABLE IF NOT EXISTS mdna_${name}`));
 assert.doesNotMatch(sql,/\bDROP\s+TABLE\b|\bTRUNCATE\b|\bDELETE\s+FROM\b/i);
});

test('public registration does not grant admin role and admin APIs require admin middleware',()=>{
 const source=fs.readFileSync(new URL('../src/registration.js',import.meta.url),'utf8');
 const billing=fs.readFileSync(new URL('../src/billing.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/role\s*===?\s*['"]admin['"]|['"]admin['"].*role/i);
 assert.match(billing,/const adminOnly=\(req,res,next\)=>req\.user\?\.role==='admin'/);
 assert.match(billing,/app\.get\('\/api\/admin\/overview',requireUser,adminOnly/);
});

test('billing collections extend storage without changing the legacy migration inventory',()=>{
 const source=fs.readFileSync(new URL('../src/storage.js',import.meta.url),'utf8');
 assert.match(source,/const legacyNames=\[[^;]+\];/);
 assert.match(source,/const names=\[\.\.\.legacyNames,'plans','subscriptions','payments','paymentReceipts','notifications','moderationLogs','adminAuditLogs','billingUsage'\]/);
 assert.match(source,/storageCollections=Object\.freeze\(\[\.\.\.legacyNames\]\)/);
});

test('receipt encryption uses authenticated AES-256-GCM and rejects tampering',async()=>{
 const {encryptReceipt,decryptReceipt}=await import('../src/billing.js');
 const key=Buffer.alloc(32,7),plain=Buffer.from('sample receipt bytes');
 const encrypted=encryptReceipt(plain,key);
 assert.equal(encrypted.algorithm,'aes-256-gcm');
 assert.deepEqual(decryptReceipt({encryptedData:encrypted},key),plain);
 const tampered={...encrypted,ciphertext:Buffer.from('tampered').toString('base64')};
 assert.throws(()=>decryptReceipt({encryptedData:tampered},key));
});

test('receipt encryption refuses missing or invalid keys',async()=>{
 const {encryptReceipt}=await import('../src/billing.js');
 assert.throws(()=>encryptReceipt(Buffer.from('receipt'),null),/not configured/i);
});

test('staging admin bootstrap script requires explicit staging guard and exact confirmation',()=>{
 const source=fs.readFileSync(new URL('../scripts/promote-admin.js',import.meta.url),'utf8');
 assert.match(source,/MISTAKEDNA_DEPLOYMENT_ENV/);
 assert.match(source,/MISTAKEDNA_ALLOW_ADMIN_BOOTSTRAP==='staging-only'/);
 assert.match(source,/PROMOTE ADMIN TO/);
 assert.match(source,/confirmation did not match/i);
});

test('Admin cannot suspend another Admin account',async()=>{
 const h=harness();
 h.rows.users=[{id:'admin-2',email:'other@example.com',role:'admin',status:'active'}];
 const handler=h.routes.get('PATCH /api/admin/users/:id/status').at(-1);
 const req={user:{id:'admin-1',role:'admin'},params:{id:'admin-2'},body:{status:'suspended'}};
 const res=response();
 await handler(req,res,()=>{});
 assert.equal(res.statusCode,403);
 assert.equal(res.body.error,'Admin accounts cannot be moderated by another Admin');
});
