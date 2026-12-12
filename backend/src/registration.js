// Pure validation used by the API and tested without a database.
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const commonPasswords=new Set(['12345678','123456789','1234567890','password','password1','password123','qwerty123','qwertyuiop','11111111','1q2w3e4r','admin123','welcome1','iloveyou','12345678a','a1234567']);
// Shared by sign-up and password reset. Returns an error string or null.
export function passwordError(password){
 if(typeof password!=='string'||password.length<8||password.length>128)return 'Password must have 8–128 characters';
 if(!/\p{L}/u.test(password)||!/\d/.test(password))return 'Password must contain a letter and a number';
 if(commonPasswords.has(password.toLowerCase()))return 'Password is too common';
 return null;
}
export function validateRegistration(raw,teacherInviteCode=''){
 const data=raw && typeof raw==='object' && !Array.isArray(raw)?raw:{};
 const name=typeof data.name==='string'?data.name.trim():'';
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
 const password=data.password;
 const role=data.role??'student';
 const locale=data.locale??'ru';
 if(name.length<2||name.length>60)return {error:'Name must have 2–60 characters'};
 if(email.length>120||!emailPattern.test(email))return {error:'Invalid email'};
 const passwordProblem=passwordError(password);
 if(passwordProblem)return {error:passwordProblem};
 if(!['student','teacher'].includes(role))return {error:'Invalid role'};
 if(!['ru','uz','en'].includes(locale))return {error:'Invalid language'};
 if(role==='teacher'){
  if(!teacherInviteCode)return {error:'TEACHER_REGISTRATION_DISABLED'};
  if(typeof data.teacherCode!=='string'||data.teacherCode.trim()!==teacherInviteCode)return {error:'TEACHER_CODE_INVALID'};
 }
 return {value:{name,email,password,role,locale,acceptTerms:data.acceptTerms===true}};
}
