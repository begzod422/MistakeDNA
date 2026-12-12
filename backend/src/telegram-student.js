import {createHash} from 'node:crypto';
export const normalizeLinkCode=x=>String(x||'').trim().toUpperCase().replace(/\s/g,'');
export function hashLinkCode(code){return createHash('sha256').update(normalizeLinkCode(code)).digest('hex');}
export function usableLink(record,now=Date.now()){return Boolean(record&&!record.usedAt&&Number.isFinite(Date.parse(record.expiresAt))&&Date.parse(record.expiresAt)>now);}
export function studentNotifyText(locale,title,site){
 const names={ru:'📚 Новое задание в MistakeDNA',uz:'📚 MistakeDNA’da yangi topshiriq',en:'📚 New MistakeDNA assignment'};
 const links={ru:'Открой учебный план:',uz:'O‘quv rejasini oching:',en:'Open your study plan:'};
 const lang=['ru','uz','en'].includes(locale)?locale:'ru';
 return `${names[lang]}\n${String(title).slice(0,100)}${site?.startsWith('https://')?`\n\n${links[lang]} ${site}/app/plan`:''}`;
}
export async function notifyLinkedStudents(users,assignment,token,site){
 if(!token)return;
 for(const u of users.filter(x=>x.telegramChatId)){
   const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),7000);
   try{
     const result=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({chat_id:u.telegramChatId,text:studentNotifyText(u.locale,assignment.title,site)}),signal:controller.signal});
     if(!result.ok)console.warn('Telegram notification rejected',result.status);
   }catch(err){console.warn('Telegram notification skipped:',err.message)}finally{clearTimeout(timer)}
 }
}
