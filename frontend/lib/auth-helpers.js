// Pure helpers for the sign-up form (no React), covered by test/auth-form.test.mjs.
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COMMON=new Set(['12345678','123456789','1234567890','password','password1','password123','qwerty123','qwertyuiop','11111111','1q2w3e4r','admin123','welcome1','iloveyou','12345678a','a1234567']);
const DOMAIN_TYPOS={'gmial.com':'gmail.com','gmai.com':'gmail.com','gamil.com':'gmail.com','gmail.con':'gmail.com','gmail.co':'gmail.com','gmail.cm':'gmail.com','yaho.com':'yahoo.com','yahoo.con':'yahoo.com','hotmial.com':'hotmail.com','outlok.com':'outlook.com','mail.ry':'mail.ru','mial.ru':'mail.ru','yandex.ry':'yandex.ru','icloud.con':'icloud.com'};

export function passwordChecks(pw=''){
  return {length:pw.length>=8,mix:/\p{L}/u.test(pw)&&/\d/.test(pw),common:COMMON.has(pw.toLowerCase())};
}
// 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong
export function passwordScore(pw=''){
  if(!pw)return 0;
  const c=passwordChecks(pw);
  if(!c.length||!c.mix||c.common)return 1;
  let s=2;
  if(pw.length>=12)s++;
  if(/[^\p{L}\d]/u.test(pw)||(/\p{Ll}/u.test(pw)&&/\p{Lu}/u.test(pw)))s++;
  return Math.min(s,4);
}
export function suggestEmail(email=''){
  const m=/^([^\s@]+)@([^\s@]+)$/.exec(email.trim().toLowerCase());
  const fix=m&&DOMAIN_TYPOS[m[2]];
  return fix?`${m[1]}@${fix}`:null;
}
// Returns a map of field -> error code (empty when the form is valid).
export function validateSignUp({name,email,password,role,invite,agree}){
  const e={};
  if(name.trim().length<2)e.name='name';
  if(!EMAIL_RE.test(email.trim()))e.email='email';
  const c=passwordChecks(password);
  if(!c.length)e.password='length';else if(!c.mix)e.password='mix';else if(c.common)e.password='common';
  if(role==='teacher'&&!invite.trim())e.invite='invite';
  if(!agree)e.agree='agree';
  return e;
}

// Keeps digits only, at most six (used for typing and pasting the emailed code).
export const normalizeCode=(value='')=>String(value).replace(/\D/g,'').slice(0,6);
export function nextCodeValue(current,index,typed){
  const raw=normalizeCode(typed);
  // Clearing a box removes that digit; typing or pasting fills forward from the box.
  return raw?(current.slice(0,index)+raw).slice(0,6):current.slice(0,index)+current.slice(index+1);
}
