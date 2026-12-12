import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRegistration} from '../src/registration.js';
const person={name:'  New Student  ',email:' TEST@Example.COM ',password:'CorrectHorse123',locale:'uz'};
test('students can register without an invitation code',()=>{
 const result=validateRegistration(person);
 assert.equal(result.value.name,'New Student');assert.equal(result.value.email,'test@example.com');
 assert.equal(result.value.role,'student');assert.equal(result.value.locale,'uz');
});
test('teachers need a configured private invitation code',()=>{
 assert.equal(validateRegistration({...person,role:'teacher'}).error,'TEACHER_REGISTRATION_DISABLED');
 assert.equal(validateRegistration({...person,role:'teacher',teacherCode:'bad'},'private-code').error,'TEACHER_CODE_INVALID');
 assert.equal(validateRegistration({...person,role:'teacher',teacherCode:'private-code'},'private-code').value.role,'teacher');
});
test('rejects invalid accounts with specific errors',()=>{
 assert.equal(validateRegistration({...person,name:'a'}).error,'Name must have 2–60 characters');
 assert.equal(validateRegistration({...person,email:'not-an-email'}).error,'Invalid email');
 assert.equal(validateRegistration({...person,password:'123'}).error,'Password must have 8–128 characters');
 assert.equal(validateRegistration({...person,role:'admin'}).error,'Invalid role');
});

test('password must contain a letter and a number and not be a common one',()=>{
  const person={name:'Ann Lee',email:'ann@example.org',password:'goodPassword123',locale:'ru'};
  assert.equal(validateRegistration({...person,password:'onlylettersss'}).error,'Password must contain a letter and a number');
  assert.equal(validateRegistration({...person,password:'123456789012'}).error,'Password must contain a letter and a number');
  assert.equal(validateRegistration({...person,password:'Password123'}).error,'Password is too common');
  assert.equal(validateRegistration({...person,password:'Пароль2026!'}).error,undefined);
  assert.equal(validateRegistration({...person,acceptTerms:true}).value.acceptTerms,true);
  assert.equal(validateRegistration(person).value.acceptTerms,false);
});
