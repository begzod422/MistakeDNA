import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
test('service availability check is connected to the real API and has three locales',()=>{
 const component=read('../components/ConnectionStatus.jsx');
 const support=read('../components/Support.jsx');
 assert.match(component,/api\('\/health'\)/);
 for(const language of ['ru','uz','en']) assert.ok(component.includes(language+': {'));
 assert.match(support,/<ConnectionStatus locale=\{locale\}\/>/);
 assert.doesNotMatch(component,/MONGO_URI|backend\/\.env|TELEGRAM_BOT_TOKEN/);
});
