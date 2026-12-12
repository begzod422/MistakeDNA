import test from 'node:test';
import assert from 'node:assert/strict';
import {t16} from '../lib/v16.js';
test('MistakeDNA v1.6 feature translations cover RU, UZ, EN',()=>{
 for(const key of ['testBuilder','testName','heatmapTitle','smartRevision','telegramTitle','telegramGetCode','aiSimple','aiExample'])for(const lang of ['ru','uz','en'])assert.ok(t16(lang,key)&&t16(lang,key)!==key,`${lang}.${key}`);
});
