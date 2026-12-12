import {isoWeek,weeklyDigest} from './v19-core.js';
let running=false;
export function weeklyWindow(timestamp=Date.now()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tashkent',weekday:'short',hour:'2-digit',hour12:false}).formatToParts(new Date(timestamp)).map(x=>[x.type,x.value]));
 return parts.weekday==='Mon'&&Number(parts.hour)>=9;
}
export async function runWeeklyDigests(store,{now=Date.now(),send}={}){
 if(running||!process.env.TELEGRAM_BOT_TOKEN||!weeklyWindow(now))return 0;
 const token=process.env.TELEGRAM_BOT_TOKEN;
 const deliver=send||(async(chat,text)=>{const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);try{const r=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:chat,text}),signal:ctl.signal});return r.ok}finally{clearTimeout(timer)}});
 running=true;let count=0;
 try{const week=isoWeek(now+5*3600000),users=(await store.all('users')).filter(u=>u.role==='student'&&u.telegramChatId&&u.telegramWeeklyEnabled===true&&u.lastWeeklyDigestWeek!==week).slice(0,100);
  if(!users.length)return 0;const attempts=await store.all('attempts');
  for(const user of users){const d=weeklyDigest(user,attempts,now),loc=user.locale||'ru';const text=loc==='uz'?`🧬 MistakeDNA — haftalik hisobot\nTestlar: ${d.attempts}\nJavoblar: ${d.answered}\nTo‘g‘ri: ${d.correct}\nMavzular: ${d.topics}`:loc==='en'?`🧬 MistakeDNA — weekly summary\nTests: ${d.attempts}\nAnswers: ${d.answered}\nCorrect: ${d.correct}\nTopics: ${d.topics}`:`🧬 MistakeDNA — недельный отчёт\nТестов: ${d.attempts}\nОтветов: ${d.answered}\nПравильных: ${d.correct}\nТем: ${d.topics}`;
   try{if(await deliver(user.telegramChatId,text)){await store.update('users',user.id,{lastWeeklyDigestWeek:week});count++;}}catch(err){console.warn('Weekly digest skipped:',err.message)}
  }
  return count;
 }finally{running=false}
}
