import test from 'node:test';
import assert from 'node:assert/strict';
import {translations,getT} from '../lib/i18n.js';
import {copy,tExtra,errorInLanguage} from '../lib/copy.js';

for(const language of ['uz','en']){
 test(`${language}: every interface and marketing text has a translation`,()=>{
  assert.deepEqual(Object.keys(translations[language]).sort(),Object.keys(translations.ru).sort());
  assert.deepEqual(Object.keys(copy[language]).sort(),Object.keys(copy.ru).sort());
  assert.deepEqual(Object.keys(copy[language].tags).sort(),Object.keys(copy.ru.tags).sort());
 });
}
test('registration and Telegram help text are translated',()=>{
 for(const language of ['ru','uz','en']){
  for(const key of ['teacherRoleExplainer','studentRoleExplainer','confirmPassword','askTelegram','telegramShort','supportFAQ6','supportFAQ6A']){
   assert.notEqual(tExtra(language,key),key);
  }
  assert.notEqual(errorInLanguage('PASSWORD_MISMATCH',language),'PASSWORD_MISMATCH');
  assert.notEqual(errorInLanguage('TEACHER_REGISTRATION_DISABLED',language),'TEACHER_REGISTRATION_DISABLED');
 }
});
test('all language menus contain essential action names',()=>{
 for(const language of ['ru','uz','en'])for(const key of ['login','register','practice','settings','teacher','logout'])assert.notEqual(getT(language)(key),key);
});
