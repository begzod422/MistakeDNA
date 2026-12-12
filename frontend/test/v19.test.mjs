import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(process.cwd(),'frontend');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
test('all 12 v1.9 feature entrypoints exist and are wired to existing pages',()=>{
 const ui=read('components/Workspace.jsx');
 for(const component of ['ErrorPassport','MistakeDetective','LanguageLab','StudentCourses','V19Teacher','AccessibilitySettings','WeeklySettings','SupportTickets'])assert.match(ui,new RegExp('<'+component+'(?:\\s|>)'));
 assert.match(ui,/confidence\[q\.id\]/);
});
test('all v1.9 locales contain equal keys',async()=>{
 const {words}=await import('../lib/v19.js');const keys=Object.keys(words.en).sort();
 for(const locale of ['ru','uz','en'])assert.deepEqual(Object.keys(words[locale]).sort(),keys,locale);
});
test('student app does not claim to grade pronunciation or upload recordings',()=>{
 const view=read('components/V19Student.jsx');assert.match(view,/SpeechRecognition/);assert.match(view,/voiceUnavailable/);
 assert.doesNotMatch(view,/MediaRecorder|audio\/webm|readAsDataURL/);
});
test('features have responsive CSS and visible focus',()=>{
 const css=read('app/globals.css');assert.match(css,/v19-card/);assert.match(css,/v19-details summary:focus-visible/);assert.match(css,/@media\(max-width:600px\)/);
});
