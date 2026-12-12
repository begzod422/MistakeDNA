import test from 'node:test';
import assert from 'node:assert/strict';
import {passwordChecks,passwordScore,suggestEmail,validateSignUp,normalizeCode,nextCodeValue} from '../lib/auth-helpers.js';

const ok={name:'Ann Lee',email:'ann@example.org',password:'goodPassword123',role:'student',invite:'',agree:true};
test('password rules match the server',()=>{
  assert.deepEqual(passwordChecks('abc'),{length:false,mix:false,common:false});
  assert.equal(passwordChecks('Пароль2026').mix,true);
  assert.equal(passwordChecks('Password123').common,true);
});
test('strength score goes from weak to strong',()=>{
  assert.equal(passwordScore(''),0);
  assert.equal(passwordScore('abc'),1);
  assert.equal(passwordScore('Password123'),1);
  assert.equal(passwordScore('lemon7tree'),2);
  assert.equal(passwordScore('lemon7tree-bridge'),4);
});
test('email typos get a suggestion',()=>{
  assert.equal(suggestEmail('ali@gmial.com'),'ali@gmail.com');
  assert.equal(suggestEmail('ali@mail.ry'),'ali@mail.ru');
  assert.equal(suggestEmail('ali@gmail.com'),null);
  assert.equal(suggestEmail('nonsense'),null);
});
test('sign-up validation reports each problem per field',()=>{
  assert.deepEqual(validateSignUp(ok),{});
  assert.equal(validateSignUp({...ok,name:'A'}).name,'name');
  assert.equal(validateSignUp({...ok,email:'ann@x'}).email,'email');
  assert.equal(validateSignUp({...ok,password:'short1'}).password,'length');
  assert.equal(validateSignUp({...ok,password:'onlyletters'}).password,'mix');
  assert.equal(validateSignUp({...ok,password:'Password123'}).password,'common');
  assert.equal(validateSignUp({...ok,role:'teacher'}).invite,'invite');
  assert.equal(validateSignUp({...ok,agree:false}).agree,'agree');
});

test('code boxes: digits only, paste fills forward, delete removes one digit',()=>{
  assert.equal(normalizeCode(' 12-34 56 78'),'123456');
  assert.equal(nextCodeValue('',0,'4'),'4');
  assert.equal(nextCodeValue('12',2,'3'),'123');
  assert.equal(nextCodeValue('',0,'123456'),'123456');
  assert.equal(nextCodeValue('1234',2,''),'124');
  assert.equal(nextCodeValue('123',1,'x'),'13');
});
