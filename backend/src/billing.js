import {createHash,randomUUID,createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {analyze} from './analytics.js';
import {banInfo} from './services/ban.service.js';

const now=()=>new Date().toISOString();
const fail=(res,code,error)=>res.status(code).json({error});
const safe=(fn)=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const paidStatuses=new Set(['pending_receipt','under_review','approved','rejected','cancelled','demo_paid']);
const defaults=[
 {id:'free',code:'free',name:'Free',price:0,currency:'UZS',periodDays:30,active:true,sort:0,features:['Базовая практика','История результатов','Базовая статистика'],limits:{aiAnalyses:3,monthlyAnswers:100}},
 {id:'premium',code:'premium',name:'Premium',price:29000,currency:'UZS',periodDays:30,active:true,sort:1,features:['Всё из Free','Расширенная статистика','Premium Zone','Больше AI-анализов'],limits:{aiAnalyses:30,monthlyAnswers:1000}},
 {id:'pro',code:'pro',name:'Pro',price:59000,currency:'UZS',periodDays:30,active:true,sort:2,features:['Всё из Premium','Углублённый анализ ошибок','Персональные рекомендации','Расширенная история'],limits:{aiAnalyses:100,monthlyAnswers:5000}},
 {id:'elite',code:'elite',name:'Elite',price:99000,currency:'UZS',periodDays:30,active:true,sort:3,features:['Всё из Pro','Максимальные лимиты','Приоритетная обработка','Полный доступ к Premium Zone'],limits:{aiAnalyses:300,monthlyAnswers:20000}},
];
const publicPlan=({id,code,name,price,currency,periodDays,features,limits,active})=>({id,code,name,price,currency,periodDays,features,limits,active});
const publicSubscription=({id,planCode,status,startsAt,endsAt,cancelAtPeriodEnd,source})=>({id,planCode,status,startsAt,endsAt,cancelAtPeriodEnd:!!cancelAtPeriodEnd,source:source||'receipt'});
const adminOnly=(req,res,next)=>req.user?.role==='admin'?next():fail(res,403,'Admin access required');

function receiptKey(){
 const raw=String(process.env.MISTAKEDNA_RECEIPT_ENCRYPTION_KEY||'').trim();
 if(!raw)return null;
 let key;try{key=/^[a-f0-9]{64}$/i.test(raw)?Buffer.from(raw,'hex'):Buffer.from(raw,'base64');}catch{return null;}
 return key.length===32?key:null;
}
export function encryptReceipt(data,key=receiptKey()){
 if(!key)throw new Error('Receipt encryption is not configured');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const ciphertext=Buffer.concat([cipher.update(data),cipher.final()]);
 return {algorithm:'aes-256-gcm',iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:ciphertext.toString('base64')};
}
export function decryptReceipt(record,key=receiptKey()){
 if(record?.encryptedData){
  if(!key)throw new Error('Receipt encryption key is not configured');
  const item=record.encryptedData,decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(item.iv,'base64'));
  decipher.setAuthTag(Buffer.from(item.tag,'base64'));
  return Buffer.concat([decipher.update(Buffer.from(item.ciphertext,'base64')),decipher.final()]);
 }
 // Backward-compatible read path for receipts created by older releases.
 if(record?.dataBase64)return Buffer.from(record.dataBase64,'base64');
 throw new Error('Receipt data is unavailable');
}

export function registerBilling(app,{store,requireUser,production=false,testMode=false,receiptParser=(req,res,next)=>next()}){
 const log=async(userId,action,targetType,targetId,details={})=>store.insert('adminAuditLogs',{id:randomUUID(),userId,action,targetType,targetId,details,createdAt:now()});
 const notify=async(userId,type,title,message,metadata={})=>store.insert('notifications',{id:randomUUID(),userId,type,title,message,metadata,readAt:null,createdAt:now()});
 const ensurePlans=async()=>{const existing=await store.all('plans');if(existing.length)return existing;for(const plan of defaults)await store.insert('plans',{...plan,createdAt:now(),updatedAt:now()});return store.all('plans');};
 const currentSubscription=async(userId)=>{
  const all=(await store.all('subscriptions')).filter(x=>x.userId===userId);
  for(const sub of all){
   if(['active','cancel_at_period_end'].includes(sub.status)&&Date.parse(sub.endsAt)<=Date.now())await store.update('subscriptions',sub.id,{status:'expired',updatedAt:now()});
   if(sub.status==='scheduled'&&Date.parse(sub.startsAt)<=Date.now())await store.update('subscriptions',sub.id,{status:'active',updatedAt:now()});
  }
  const rows=(await store.all('subscriptions')).filter(x=>x.userId===userId&&['active','cancel_at_period_end'].includes(x.status)&&Date.parse(x.startsAt)<=Date.now()&&Date.parse(x.endsAt)>Date.now()).sort((a,b)=>Date.parse(b.endsAt)-Date.parse(a.endsAt));
  return rows[0]||null;
 };
 const createSubscription=async(payment,plan,source)=>{
  const active=await currentSubscription(payment.userId);const startsAt=active&&Date.parse(active.endsAt)>Date.now()?active.endsAt:now();
  const endsAt=new Date(Date.parse(startsAt)+plan.periodDays*86400000).toISOString();
  const sub={id:randomUUID(),userId:payment.userId,planCode:plan.code,status:Date.parse(startsAt)>Date.now()?'scheduled':'active',startsAt,endsAt,cancelAtPeriodEnd:false,source,paymentId:payment.id,createdAt:now()};
  await store.insert('subscriptions',sub);return sub;
 };
 const activePlan=async(userId)=>{
  const plans=await ensurePlans(),sub=await currentSubscription(userId);
  return sub?(plans.find(p=>p.code===sub.planCode)||plans.find(p=>p.code==='free')):plans.find(p=>p.code==='free');
 };
 const ownedPayment=async(id,userId)=>{const p=await store.byId('payments',id);return p&&p.userId===userId?p:null;};

 app.get('/api/billing/plans',safe(async(req,res)=>{const plans=(await ensurePlans()).filter(p=>p.active).sort((a,b)=>a.sort-b.sort);res.json({plans:plans.map(publicPlan)});}));
 app.get('/api/billing/premium-zone',requireUser,safe(async(req,res)=>{
  const plan=await activePlan(req.user.id);if(plan.code==='free')return fail(res,403,'Premium Zone requires Premium, Pro, or Elite.');
  const attempts=(await store.all('attempts')).filter(a=>a.userId===req.user.id).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  const analytics=analyze(attempts);
  res.json({available:true,plan:publicPlan(plan),analytics,recentAttempts:attempts.slice(0,20).map(({id,topic,score,total,createdAt})=>({id,topic,score,total,createdAt}))});
 }));
 app.get('/api/billing/me',requireUser,safe(async(req,res)=>{
  const plan=await activePlan(req.user.id),subscription=await currentSubscription(req.user.id);
  const payments=(await store.all('payments')).filter(p=>p.userId===req.user.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,30).map(({id,planCode,amount,currency,status,createdAt,updatedAt})=>({id,planCode,amount,currency,status,createdAt,updatedAt}));
  const notifications=(await store.all('notifications')).filter(n=>n.userId===req.user.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,30);
  const since=Date.now()-30*86400000;const usage=(await store.all('billingUsage')).filter(x=>x.userId===req.user.id&&x.type==='ai'&&Date.parse(x.createdAt)>=since).length;
  res.json({plan:publicPlan(plan),subscription:subscription?publicSubscription(subscription):null,payments,notifications,testMode:!!testMode,usage:{aiAnalyses:usage,aiLimit:plan.limits?.aiAnalyses??0,answersLimit:plan.limits?.monthlyAnswers??0}});
 }));
 app.post('/api/billing/checkout',requireUser,safe(async(req,res)=>{
  const code=String(req.body?.planCode||'').toLowerCase();const plans=await ensurePlans();const plan=plans.find(p=>p.code===code&&p.active);
  if(!plan)return fail(res,404,'Plan unavailable');
  if(plan.code==='free')return fail(res,400,'Free plan does not require checkout');
  const existing=(await store.all('payments')).find(p=>p.userId===req.user.id&&p.planCode===code&&['pending_receipt','under_review'].includes(p.status));
  if(existing)return res.status(200).json({payment:{id:existing.id,amount:existing.amount,currency:existing.currency,status:existing.status},reused:true});
  const payment={id:randomUUID(),userId:req.user.id,planCode:plan.code,planName:plan.name,amount:plan.price,currency:plan.currency,status:'pending_receipt',testMode:!!testMode,createdAt:now(),updatedAt:now()};
  await store.insert('payments',payment);await notify(req.user.id,'payment','Заказ создан',`Заказ ${plan.name} создан. Загрузите чек для проверки.`,{paymentId:payment.id,key:'order_created',plan:plan.name});
  res.status(201).json({payment:{id:payment.id,amount:payment.amount,currency:payment.currency,status:payment.status},testMode:!!testMode});
 }));
 // Receipt bytes are accepted only as application/octet-stream; JSON limits remain unchanged.
 app.post('/api/billing/payments/:id/receipt',requireUser,receiptParser,safe(async(req,res)=>{
  const payment=await ownedPayment(req.params.id,req.user.id);if(!payment)return fail(res,404,'Payment unavailable');
  if(!['pending_receipt','rejected'].includes(payment.status))return fail(res,409,'Receipt cannot be changed in this payment state');
  if(!String(req.get('content-type')||'').toLowerCase().startsWith('application/octet-stream'))return fail(res,415,'Use application/octet-stream for receipt uploads');
  const data=Buffer.isBuffer(req.body)?req.body:Buffer.alloc(0);if(data.length>5*1024*1024)return fail(res,413,'Receipt must be 5 MB or smaller');
  if(!data.length)return fail(res,400,'Receipt file is empty');
  let mime=null,ext=null;
  if(data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){mime='image/png';ext='png';}
  else if(data[0]===0xff&&data[1]===0xd8&&data[2]===0xff){mime='image/jpeg';ext='jpg';}
  else if(data.subarray(0,5).toString()==='%PDF-'){mime='application/pdf';ext='pdf';}
  if(!mime)return fail(res,415,'Only PNG, JPEG, or PDF receipts are accepted');
  const key=receiptKey();if(!key)return fail(res,503,'Receipt uploads are temporarily unavailable: encryption is not configured');
  const sha256=createHash('sha256').update(data).digest('hex');
  if((await store.all('paymentReceipts')).some(r=>r.sha256===sha256))return fail(res,409,'This receipt was already submitted');
  const previous=(await store.all('paymentReceipts')).find(r=>r.paymentId===payment.id);
  const receipt={id:previous?.id||randomUUID(),paymentId:payment.id,userId:req.user.id,mime,extension:ext,size:data.length,sha256,encryptedData:encryptReceipt(data,key),createdAt:now()};
  if(previous)await store.update('paymentReceipts',previous.id,receipt);else await store.insert('paymentReceipts',receipt);
  await store.update('payments',payment.id,{status:'under_review',updatedAt:now()});
  await notify(req.user.id,'payment','Чек отправлен','Чек получен и ожидает проверки.',{paymentId:payment.id,key:'receipt_sent'});
  res.status(201).json({ok:true,status:'under_review'});
 }));
 app.post('/api/billing/subscription/cancel',requireUser,safe(async(req,res)=>{
  const sub=await currentSubscription(req.user.id);if(!sub)return fail(res,404,'Active subscription not found');
  const updated=await store.update('subscriptions',sub.id,{status:'cancel_at_period_end',cancelAtPeriodEnd:true,updatedAt:now()});
  await notify(req.user.id,'subscription','Автопродление отключено','Доступ сохранится до конца оплаченного периода.',{subscriptionId:sub.id,key:'auto_renew_off'});
  res.json({subscription:updated});
 }));
 app.patch('/api/billing/notifications/:id/read',requireUser,safe(async(req,res)=>{
  const item=await store.byId('notifications',req.params.id);if(!item||item.userId!==req.user.id)return fail(res,404,'Notification unavailable');
  const updated=await store.update('notifications',item.id,{readAt:now()});res.json({notification:{id:updated.id,readAt:updated.readAt}});
 }));

 // Demo settlement never runs in production and never contacts a payment provider.
 app.post('/api/billing/demo/complete',requireUser,safe(async(req,res)=>{
  if(!testMode)return fail(res,404,'Demo checkout is disabled');
  const payment=await ownedPayment(String(req.body?.paymentId||''),req.user.id);if(!payment)return fail(res,404,'Payment unavailable');
  if(!['pending_receipt','under_review'].includes(payment.status))return fail(res,409,'Payment is not awaiting demo settlement');
  const plan=(await ensurePlans()).find(p=>p.code===payment.planCode);if(!plan)return fail(res,404,'Plan unavailable');
  const sub=await createSubscription(payment,plan,'demo');await store.update('payments',payment.id,{status:'demo_paid',updatedAt:now()});
  await notify(req.user.id,'subscription','Тестовая подписка активирована',`${plan.name} активирован в Demo-режиме. Реального платежа не было.`,{subscriptionId:sub.id,key:'demo_activated',plan:plan.name});
  res.status(201).json({subscription:sub,notice:'Demo only: no real money was charged.'});
 }));

 // Admin APIs. Admin role is intentionally not assignable through public registration.
 app.get('/api/admin/overview',requireUser,adminOnly,safe(async(req,res)=>{
  const [users,payments,subscriptions,receipts,plans]=await Promise.all(['users','payments','subscriptions','paymentReceipts','plans'].map(x=>store.all(x)));
  res.json({counts:{users:users.length,pendingPayments:payments.filter(p=>['pending_receipt','under_review'].includes(p.status)).length,activeSubscriptions:subscriptions.filter(s=>s.status==='active'&&Date.parse(s.endsAt)>Date.now()).length,receipts:receipts.length,suspendedUsers:users.filter(u=>banInfo(u)).length,premiumUsers:new Set(subscriptions.filter(x=>['active','cancel_at_period_end'].includes(x.status)&&Date.parse(x.startsAt)<=Date.now()&&Date.parse(x.endsAt)>Date.now()).map(x=>x.userId)).size},recentPayments:payments.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,20).map(({id,userId,planCode,amount,currency,status,createdAt})=>({id,userId,planCode,amount,currency,status,createdAt})),plans:plans.map(publicPlan)});
 }));
 app.get('/api/admin/payments',requireUser,adminOnly,safe(async(req,res)=>{
  const payments=(await store.all('payments')).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,200);
  const users=await store.all('users');res.json({payments:payments.map(p=>({...p,userEmail:users.find(u=>u.id===p.userId)?.email||null}))});
 }));
 app.get('/api/admin/payments/:id/receipt',requireUser,adminOnly,safe(async(req,res)=>{
  const receipt=(await store.all('paymentReceipts')).find(r=>r.paymentId===req.params.id);if(!receipt)return fail(res,404,'Receipt unavailable');
  let data;try{data=decryptReceipt(receipt);}catch(error){return fail(res,503,error.message);}
  res.json({receipt:{id:receipt.id,mime:receipt.mime,extension:receipt.extension,size:receipt.size,dataBase64:data.toString('base64')}});
 }));
 app.post('/api/admin/payments/:id/decision',requireUser,adminOnly,safe(async(req,res)=>{
  const payment=await store.byId('payments',req.params.id);if(!payment)return fail(res,404,'Payment unavailable');
  const decision=req.body?.decision;if(!['approve','reject'].includes(decision))return fail(res,400,'Invalid decision');
  if(payment.status!=='under_review')return fail(res,409,'Payment must have a submitted receipt before review');
  const submittedReceipt=(await store.all('paymentReceipts')).find(r=>r.paymentId===payment.id);if(!submittedReceipt)return fail(res,409,'Payment receipt is missing');
  if(decision==='reject'){ 
   await store.update('payments',payment.id,{status:'rejected',updatedAt:now(),reviewedBy:req.user.id});
   await notify(payment.userId,'payment','Чек отклонён','Пожалуйста, проверьте чек и отправьте его повторно.',{paymentId:payment.id,key:'receipt_rejected'});
  }else{
   const plan=(await ensurePlans()).find(p=>p.code===payment.planCode);if(!plan)return fail(res,409,'Plan no longer exists');
   const sub=await createSubscription(payment,plan,'receipt');await store.update('payments',payment.id,{status:'approved',updatedAt:now(),reviewedBy:req.user.id,subscriptionId:sub.id});
   await notify(payment.userId,'subscription','Оплата подтверждена',`Тариф ${plan.name} активирован.`,{subscriptionId:sub.id,key:'payment_approved',plan:plan.name,endsAt:sub.endsAt});
  }
  await log(req.user.id,`payment_${decision}`,'payment',payment.id,{userId:payment.userId});res.json({ok:true,status:decision==='approve'?'approved':'rejected'});
 }));
 app.patch('/api/admin/plans/:code',requireUser,adminOnly,safe(async(req,res)=>{
  const plans=await ensurePlans(),plan=plans.find(p=>p.code===req.params.code);if(!plan)return fail(res,404,'Plan unavailable');
  const patch={};if(req.body?.price!==undefined){if(!Number.isSafeInteger(req.body.price)||req.body.price<0||req.body.price>100000000)return fail(res,400,'Invalid price');patch.price=req.body.price;}
  if(req.body?.active!==undefined){if(typeof req.body.active!=='boolean'||plan.code==='free'&&!req.body.active)return fail(res,400,'Invalid active state');patch.active=req.body.active;}
  if(req.body?.features!==undefined){if(!Array.isArray(req.body.features)||req.body.features.length>20||req.body.features.some(x=>typeof x!=='string'||x.length>120))return fail(res,400,'Invalid features');patch.features=req.body.features;}
  patch.updatedAt=now();const updated=await store.update('plans',plan.id,patch);await log(req.user.id,'plan_updated','plan',plan.code,patch);res.json({plan:publicPlan(updated)});
 }));
 app.get('/api/admin/users',requireUser,adminOnly,safe(async(req,res)=>{
  const q=String(req.query?.q||'').trim().toLowerCase().slice(0,80);
  const subs=await store.all('subscriptions');
  const activeFor=id=>subs.filter(x=>x.userId===id&&['active','cancel_at_period_end'].includes(x.status)&&Date.parse(x.startsAt)<=Date.now()&&Date.parse(x.endsAt)>Date.now()).sort((a,b)=>Date.parse(b.endsAt)-Date.parse(a.endsAt))[0];
  let users=(await store.all('users')).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  if(q)users=users.filter(u=>String(u.email||'').toLowerCase().includes(q)||String(u.name||'').toLowerCase().includes(q));
  res.json({users:users.slice(0,200).map(u=>{const ban=banInfo(u),sub=activeFor(u.id);return {id:u.id,name:u.name,email:u.email,role:u.role,status:ban?'suspended':'active',ban,subscription:sub?{planCode:sub.planCode,status:sub.status,endsAt:sub.endsAt,source:sub.source||'receipt'}:null,createdAt:u.createdAt};})});
 }));
 // Ban for a fixed time (durationHours) or until an admin lifts it (permanent: true). The user sees the end date and the reason.
 app.patch('/api/admin/users/:id/status',requireUser,adminOnly,safe(async(req,res)=>{
  const user=await store.byId('users',req.params.id);if(!user)return fail(res,404,'User unavailable');if(user.id===req.user.id)return fail(res,400,'You cannot change your own account status');
  if(user.role==='admin')return fail(res,403,'Admin accounts cannot be moderated by another Admin');
  const status=req.body?.status;if(!['active','suspended'].includes(status))return fail(res,400,'Invalid status');
  const reason=String(req.body?.reason||'').trim().slice(0,300);
  let patch,until=null;
  if(status==='suspended'){
   if(req.body?.permanent!==true){
    const hours=Number(req.body?.durationHours);
    if(!Number.isFinite(hours)||hours<1||hours>87600)return fail(res,400,'Invalid ban duration');
    until=new Date(Date.now()+Math.round(hours*3600000)).toISOString();
   }
   patch={status,suspendedUntil:until,suspendReason:reason||null};
  }else patch={status,suspendedUntil:null,suspendReason:null};
  patch.statusUpdatedAt=now();patch.statusUpdatedBy=req.user.id;
  await store.update('users',user.id,patch);
  await store.insert('moderationLogs',{id:randomUUID(),adminId:req.user.id,userId:user.id,action:status,reason,until,createdAt:now()});
  await log(req.user.id,'user_status_changed','user',user.id,{status,until,permanent:status==='suspended'&&!until,reason});
  if(status==='suspended')await notify(user.id,'security','Аккаунт заблокирован',until?`Доступ ограничен до ${until}.${reason?` Причина: ${reason}`:''}`:`Доступ ограничен без срока.${reason?` Причина: ${reason}`:''}`,{key:'account_banned',until,permanent:!until,reason});
  else await notify(user.id,'security','Доступ восстановлен','Администратор снял ограничение с вашего аккаунта.',{key:'account_unbanned'});
  res.json({ok:true,status,ban:status==='suspended'?{permanent:!until,until,reason}:null});
 }));
 // Owner tools: give a plan (replaces the current one), add days to the current plan, or take the plan away.
 app.post('/api/admin/users/:id/subscription',requireUser,adminOnly,safe(async(req,res)=>{
  const user=await store.byId('users',req.params.id);if(!user)return fail(res,404,'User unavailable');
  const action=req.body?.action;if(!['grant','extend','revoke'].includes(action))return fail(res,400,'Invalid subscription action');
  const days=Number(req.body?.days);
  if(action!=='revoke'&&(!Number.isInteger(days)||days<1||days>3650))return fail(res,400,'Invalid subscription days');
  const plans=await ensurePlans();
  const live=x=>x.userId===user.id&&['active','scheduled','cancel_at_period_end'].includes(x.status)&&Date.parse(x.endsAt)>Date.now();
  const endLive=async status=>{for(const x of (await store.all('subscriptions')).filter(live))await store.update('subscriptions',x.id,{status,endsAt:now(),updatedAt:now()});};
  if(action==='grant'){
   const plan=plans.find(p=>p.code===String(req.body?.planCode||'').toLowerCase()&&p.code!=='free');if(!plan)return fail(res,404,'Plan unavailable');
   await endLive('replaced');
   const sub={id:randomUUID(),userId:user.id,planCode:plan.code,status:'active',startsAt:now(),endsAt:new Date(Date.now()+days*86400000).toISOString(),cancelAtPeriodEnd:false,source:'admin',grantedBy:req.user.id,createdAt:now()};
   await store.insert('subscriptions',sub);
   await log(req.user.id,'subscription_granted','user',user.id,{planCode:plan.code,days,endsAt:sub.endsAt});
   await notify(user.id,'subscription','Тариф выдан',`Администратор выдал вам тариф ${plan.name} до ${sub.endsAt}.`,{subscriptionId:sub.id,key:'premium_granted',plan:plan.name,endsAt:sub.endsAt,days});
   return res.status(201).json({subscription:publicSubscription(sub),plan:publicPlan(plan)});
  }
  if(action==='extend'){
   const current=await currentSubscription(user.id);if(!current)return fail(res,409,'No active subscription to extend');
   const endsAt=new Date(Math.max(Date.parse(current.endsAt),Date.now())+days*86400000).toISOString();
   const updated=await store.update('subscriptions',current.id,{endsAt,updatedAt:now(),extendedBy:req.user.id});
   const plan=plans.find(p=>p.code===current.planCode)||{name:current.planCode,code:current.planCode};
   await log(req.user.id,'subscription_extended','user',user.id,{planCode:current.planCode,days,endsAt});
   await notify(user.id,'subscription','Тариф продлён',`Тариф ${plan.name} продлён до ${endsAt}.`,{subscriptionId:current.id,key:'premium_extended',plan:plan.name,endsAt,days});
   return res.json({subscription:publicSubscription(updated),plan:publicPlan(plan)});
  }
  if(!(await store.all('subscriptions')).some(live))return fail(res,409,'No active subscription to revoke');
  await endLive('revoked');
  await log(req.user.id,'subscription_revoked','user',user.id,{});
  await notify(user.id,'subscription','Тариф отключён','Администратор отключил ваш платный тариф.',{key:'premium_revoked'});
  res.json({ok:true});
 }));
 app.get('/api/admin/moderation',requireUser,adminOnly,safe(async(req,res)=>{
  const [reports,tickets]=await Promise.all([store.all('questionReports'),store.all('supportTickets')]);
  res.json({reports:reports.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,100),tickets:tickets.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,100)});
 }));
 app.patch('/api/admin/moderation/:kind/:id',requireUser,adminOnly,safe(async(req,res)=>{
  const collection=req.params.kind==='report'?'questionReports':req.params.kind==='ticket'?'supportTickets':null;if(!collection)return fail(res,400,'Invalid moderation item');
  const item=await store.byId(collection,req.params.id);if(!item)return fail(res,404,'Moderation item unavailable');
  const status=String(req.body?.status||'');if(!['open','reviewing','resolved','dismissed'].includes(status))return fail(res,400,'Invalid status');
  await store.update(collection,item.id,{status,moderatedAt:now(),moderatedBy:req.user.id});await log(req.user.id,'moderation_status_changed',req.params.kind,item.id,{status});res.json({ok:true,status});
 }));
 app.get('/api/admin/audit',requireUser,adminOnly,safe(async(req,res)=>{
  const logs=(await store.all('adminAuditLogs')).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,200);res.json({logs});
 }));
 const aiQuota= safe(async(req,res,next)=>{
  if(!process.env.OPENAI_API_KEY)return next();
  if(req.path.startsWith('/api/v19/language/')&&req.body?.useAI!==true)return next();
  const plan=await activePlan(req.user.id),limit=plan.limits?.aiAnalyses??0,since=Date.now()-30*86400000;
  const used=(await store.all('billingUsage')).filter(x=>x.userId===req.user.id&&x.type==='ai'&&Date.parse(x.createdAt)>=since).length;
  if(used>=limit)return fail(res,429,`AI monthly limit reached for ${plan.name}. Upgrade your plan to continue.`);
  await store.insert('billingUsage',{id:randomUUID(),userId:req.user.id,type:'ai',createdAt:now()});next();
 });
 const checkAnswerQuota=async(userId,additional)=>{
  const plan=await activePlan(userId),limit=plan.limits?.monthlyAnswers??0,since=Date.now()-30*86400000;
  const attempts=(await store.all('attempts')).filter(x=>x.userId===userId&&Date.parse(x.createdAt)>=since);
  const used=attempts.reduce((sum,x)=>sum+(Number(x.total)||0),0);
  return used+additional>limit?{allowed:false,used,limit,plan:plan.name}: {allowed:true,used,limit,plan:plan.name};
 };
 return {aiQuota,checkAnswerQuota,activePlan};
}
