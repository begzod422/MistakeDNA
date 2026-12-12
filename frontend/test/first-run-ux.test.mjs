import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const workspace=readFileSync(new URL('../components/Workspace.jsx',import.meta.url),'utf8');
const billing=readFileSync(new URL('../components/BillingCenter.jsx',import.meta.url),'utf8');

test('new students see a clear first action in all three languages',()=>{
  for(const phrase of ['Начать первый тест','Birinchi testni boshlash','Take your first quiz']) assert.ok(workspace.includes(phrase),`missing ${phrase}`);
  assert.ok(workspace.includes("const firstRun=!!stats&&(stats.totalAnswers??0)===0"));
});

test('advanced dashboard panels stay hidden until a student has answered questions',()=>{
  assert.ok(workspace.includes('{!firstRun&&<div className="stats-grid">'));
  assert.ok(workspace.includes('{!firstRun&&<details className="dashboard-more">'));
});

test('student navigation uses clearer labels and premium is grouped with plans',()=>{
  assert.ok(workspace.includes("ru:'Мои ошибки'"));
  assert.ok(workspace.includes("ru:'Мой план'"));
  assert.ok(billing.includes('href="/app/premium"'));
});
