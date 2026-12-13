import test from 'node:test';
import assert from 'node:assert/strict';
import {registerBilling} from '../src/billing.js';
import {banInfo} from '../src/services/ban.service.js';

function harness(){
 const rows={users:[{id:'admin1',role:'admin',name:'Owner',email:'owner@x.test'},{id:'u1',role:'student',name:'Ann',email:'ann@x.test',status:'active'},{id:'admin2',role:'admin',name:'Other',email:'o2@x.test'}]};
 const routes=new Map();
 const store={
  async all(name){return (rows[name]||[]).map(x=>({...x}));},
  async byId(name,id){const x=(rows[name]||[]).find(r=>r.id===id);return x?{...x}:null;},
  async insert(name,doc){(rows[name]||=[]).push({...doc});return doc;},
  async update(name,id,patch){const item=(rows[name]||[]).find(x=>x.id===id);if(!item)return null;Object.assign(item,patch);return {...item};}
 };
 const app={get(p,...h){routes.set(`GET ${p}`,h);},post(p,...h){routes.set(`POST ${p}`,h);},patch(p,...h){routes.set(`PATCH ${p}`,h);}};
 registerBilling(app,{store,requireUser:(req,res,next)=>next(),production:false});
 const call=async(key,req)=>{const res={statusCode:200,body:null,status(c){this.statusCode=c;return this;},json(d){this.body=d;return this;}};const h=routes.get(key);await h.at(-1)({params:{},query:{},body:{},...req},res,e=>{throw e;});return res;};
 return {rows,routes,call};
}
const admin={id:'admin1',role:'admin'};

test('admin routes for bans and plans are guarded by the admin middleware',async()=>{
 const h=harness();
 for(const key of ['PATCH /api/admin/users/:id/status','POST /api/admin/users/:id/subscription','GET /api/admin/users']){
  const res={statusCode:200,body:null,status(c){this.statusCode=c;return this;},json(d){this.body=d;return this;}};
  h.routes.get(key)[1]({user:{id:'u1',role:'student'}},res,()=>{});
  assert.equal(res.statusCode,403,key);
 }
});

test('a timed ban stores the end date and reason and tells the user',async()=>{
 const h=harness();
 const res=await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body:{status:'suspended',durationHours:48,reason:'Spam'}});
 assert.equal(res.statusCode,200);
 const user=h.rows.users.find(u=>u.id==='u1');
 assert.equal(user.status,'suspended');assert.equal(user.suspendReason,'Spam');
 const hours=(Date.parse(user.suspendedUntil)-Date.now())/3600000;
 assert.ok(hours>47.9&&hours<48.1);
 assert.deepEqual(banInfo(user),{permanent:false,until:user.suspendedUntil,reason:'Spam'});
 const note=h.rows.notifications.at(-1);
 assert.equal(note.metadata.key,'account_banned');assert.equal(note.metadata.reason,'Spam');
 assert.ok(h.rows.adminAuditLogs.some(x=>x.action==='user_status_changed'));
});

test('a ban that has ended no longer counts, and a permanent ban has no end date',async()=>{
 assert.equal(banInfo({status:'suspended',suspendedUntil:new Date(Date.now()-1000).toISOString()}),null);
 assert.equal(banInfo({status:'active'}),null);
 assert.deepEqual(banInfo({status:'suspended'}),{permanent:true,until:null,reason:''});
 const h=harness();
 await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body:{status:'suspended',permanent:true}});
 assert.equal(h.rows.users.find(u=>u.id==='u1').suspendedUntil,null);
});

test('a ban needs a valid duration and cannot target an admin or yourself',async()=>{
 const h=harness();
 for(const body of [{status:'suspended'},{status:'suspended',durationHours:0},{status:'suspended',durationHours:999999},{status:'suspended',durationHours:'abc'}]){
  const res=await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body});
  assert.equal(res.statusCode,400,JSON.stringify(body));
 }
 assert.equal((await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'admin2'},body:{status:'suspended',permanent:true}})).statusCode,403);
 assert.equal((await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'admin1'},body:{status:'suspended',permanent:true}})).statusCode,400);
});

test('lifting a ban clears the end date and the reason',async()=>{
 const h=harness();
 await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body:{status:'suspended',durationHours:5,reason:'x'}});
 await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body:{status:'active'}});
 const user=h.rows.users.find(u=>u.id==='u1');
 assert.equal(user.status,'active');assert.equal(user.suspendedUntil,null);assert.equal(user.suspendReason,null);
 assert.equal(h.rows.notifications.at(-1).metadata.key,'account_unbanned');
});

test('admin can give a plan for a chosen number of days and the user sees it',async()=>{
 const h=harness();
 const res=await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'pro',days:30}});
 assert.equal(res.statusCode,201);
 assert.equal(res.body.subscription.planCode,'pro');assert.equal(res.body.subscription.source,'admin');
 assert.equal(res.body.subscription.grantedBy,undefined);
 const days=(Date.parse(res.body.subscription.endsAt)-Date.now())/86400000;
 assert.ok(days>29.99&&days<30.01);
 const me=await h.call('GET /api/billing/me',{user:{id:'u1'}});
 assert.equal(me.body.plan.code,'pro');assert.equal(me.body.subscription.endsAt,res.body.subscription.endsAt);
 assert.equal(me.body.subscription.grantedBy,undefined);
 assert.equal(h.rows.notifications.find(n=>n.metadata?.key==='premium_granted').metadata.plan,'Pro');
});

test('giving a different plan replaces the current one instead of stacking them',async()=>{
 const h=harness();
 await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'premium',days:10}});
 await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'elite',days:5}});
 assert.deepEqual(h.rows.subscriptions.map(x=>x.status),['replaced','active']);
 const me=await h.call('GET /api/billing/me',{user:{id:'u1'}});
 assert.equal(me.body.plan.code,'elite');
});

test('extending adds days after the current end date; it needs an active plan',async()=>{
 const h=harness();
 assert.equal((await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'extend',days:7}})).statusCode,409);
 const granted=await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'premium',days:30}});
 const ext=await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'extend',days:15}});
 assert.equal(ext.statusCode,200);
 const gained=(Date.parse(ext.body.subscription.endsAt)-Date.parse(granted.body.subscription.endsAt))/86400000;
 assert.ok(gained>14.99&&gained<15.01);
 assert.equal(h.rows.subscriptions.length,1);
 assert.equal(h.rows.notifications.at(-1).metadata.key,'premium_extended');
});

test('revoking returns the user to Free, and bad input is refused',async()=>{
 const h=harness();
 await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'pro',days:30}});
 assert.equal((await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'revoke'}})).statusCode,200);
 assert.equal((await h.call('GET /api/billing/me',{user:{id:'u1'}})).body.plan.code,'free');
 assert.equal((await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'revoke'}})).statusCode,409);
 for(const body of [{action:'grant',planCode:'free',days:5},{action:'grant',planCode:'gold',days:5},{action:'grant',planCode:'pro',days:0},{action:'grant',planCode:'pro',days:99999},{action:'grant',planCode:'pro',days:1.5},{action:'nope'}]){
  const res=await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body});
  assert.ok([400,404].includes(res.statusCode),JSON.stringify(body));
 }
});

test('the user list shows ban and plan state and can be searched',async()=>{
 const h=harness();
 await h.call('PATCH /api/admin/users/:id/status',{user:admin,params:{id:'u1'},body:{status:'suspended',durationHours:2}});
 await h.call('POST /api/admin/users/:id/subscription',{user:admin,params:{id:'u1'},body:{action:'grant',planCode:'premium',days:3}});
 const all=await h.call('GET /api/admin/users',{user:admin});
 const ann=all.body.users.find(u=>u.id==='u1');
 assert.equal(ann.status,'suspended');assert.equal(ann.ban.permanent,false);assert.equal(ann.subscription.planCode,'premium');
 const found=await h.call('GET /api/admin/users',{user:admin,query:{q:'ANN@'}});
 assert.deepEqual(found.body.users.map(u=>u.id),['u1']);
});
