// Browser-tab-only draft: not sent to a server until the exam is submitted.
// The session ID scopes each draft to exactly one exam session.
const PREFIX='mistakedna:exam-draft:v1:';
export function examDraftKey(sessionId){
 return PREFIX+String(sessionId||'');
}
export function sanitizeDraft(value,questions){
 const allowed = new Map((questions||[]).map(q=>[String(q.id),Array.isArray(q.options)?q.options.length:4]));
 const result={};
 if(!value||typeof value!=='object'||Array.isArray(value))return result;
 for(const [key,choice] of Object.entries(value)){
  if(allowed.has(key)&&Number.isInteger(choice)&&choice>=0&&choice<allowed.get(key))result[key]=choice;
 }
 return result;
}
export function readExamDraft(storage,sessionId,questions,expiresAt){
 if(!storage||!sessionId)return {};
 if(expiresAt&&Date.parse(expiresAt)<=Date.now()){clearExamDraft(storage,sessionId);return {}}
 try {
  const raw=storage.getItem(examDraftKey(sessionId));
  if(!raw)return {};
  const parsed=JSON.parse(raw);
  return sanitizeDraft(parsed.answers,questions);
 } catch {return {}}
}
export function saveExamDraft(storage,sessionId,answers){
 if(!storage||!sessionId)return false;
 try {storage.setItem(examDraftKey(sessionId),JSON.stringify({answers,savedAt:Date.now()}));return true}
 catch {return false}
}
export function clearExamDraft(storage,sessionId){
 if(!storage||!sessionId)return;
 try {storage.removeItem(examDraftKey(sessionId))}catch{}
}
