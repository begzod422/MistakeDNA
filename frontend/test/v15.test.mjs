import test from 'node:test';
import assert from 'node:assert/strict';
import {v15,tV15} from '../lib/v15.js';

test('v1.5 translations contain identical non-empty keys for RU UZ EN',()=>{
 const langs=['ru','uz','en'];
 const keys=Object.keys(v15.en).sort();
 for(const lang of langs){
  assert.deepEqual(Object.keys(v15[lang]).sort(),keys,lang);
  for(const key of keys){assert.ok(typeof v15[lang][key]==='string'&&v15[lang][key].trim(),lang+'.'+key)}
 }
 assert.equal(tV15('ru','personalTask'),'Индивидуальное задание');
});
