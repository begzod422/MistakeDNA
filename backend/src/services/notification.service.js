import {store} from '../storage.js';
import {notifyLinkedStudents} from '../telegram-student.js';
import {dayKey,dueForStudent} from '../v18-tools.js';
import {publicSite} from '../config/env.js';

export async function alertNewAssignment(assignment){
 if(!process.env.TELEGRAM_BOT_TOKEN)return;
 const users=(await store.all('users')).filter(u=>u.role==='student'&&u.classIds?.includes(assignment.classId)&&(!assignment.studentId||assignment.studentId===u.id));
 void notifyLinkedStudents(users.slice(0,100),assignment,process.env.TELEGRAM_BOT_TOKEN,publicSite).catch(e=>console.warn('Telegram assignment alert:',e.message));
}

// Telegram reminders are opt-in, deduplicated by local Tashkent day.
// Background tasks are best-effort and may be delayed when the host sleeps.
let reminderRunning=false;
export async function processReminders(now=Date.now(),send=async(chatId,message)=>{
 const token=process.env.TELEGRAM_BOT_TOKEN;
 if(!token)return false;
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),7000);
 try{const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chatId,text:message}),signal:controller.signal});return r.ok}finally{clearTimeout(timer)}
}){
 if(reminderRunning||!process.env.TELEGRAM_BOT_TOKEN)return 0;
 reminderRunning=true;let sent=0;
 try{
  const day=dayKey(now),users=(await store.all('users')).filter(u=>u.role==='student'&&u.telegramChatId&&u.telegramReminderEnabled===true&&u.lastReminderDay!==day);
  if(!users.length)return 0;
  const [assignments,attempts,reviews]=await Promise.all([store.all('assignments'),store.all('attempts'),store.all('reviewSchedules')]);
  for(const user of users.slice(0,100)){
   const {upcoming,dueReviews}=dueForStudent(user,assignments,attempts,reviews,now);
   if(!upcoming.length&&!dueReviews.length)continue;
   const lang=user.locale==='uz'?'uz':user.locale==='en'?'en':'ru';
   const text=lang==='uz'?`📚 MistakeDNA: ${upcoming.length} ta yaqin topshiriq, ${dueReviews.length} ta takrorlash.`:lang==='en'?`📚 MistakeDNA: ${upcoming.length} assignments due soon, ${dueReviews.length} reviews ready.`:`📚 MistakeDNA: скоро сдать заданий — ${upcoming.length}, пора повторить тем — ${dueReviews.length}.`;
   try{if(await send(user.telegramChatId,`${text}${publicSite?`\n${publicSite}/app/plan`:''}`)){await store.update('users',user.id,{lastReminderDay:day});sent++}}catch(e){console.warn('Reminder skipped:',e.message)}
  }
  return sent;
 }finally{reminderRunning=false}
}
