import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,balanceAnswerPosition} from '../src/questions.js';
import {challengeQuestions} from '../src/challenge-questions.js';

const all = [...questions, ...challengeQuestions];

test('balanceAnswerPosition keeps the same options and the same right answer', () => {
  const result = balanceAnswerPosition(['a', 'b', 'c', 'd'], 1, 3);
  assert.equal(result.correct, 3);
  assert.equal(result.options[3], 'b');
  assert.deepEqual([...result.options].sort(), ['a', 'b', 'c', 'd']);
});

test('the right answer is spread across A, B, C and D', () => {
  for (const bank of [questions, challengeQuestions]) {
    const counts = [0, 1, 2, 3].map(i => bank.filter(q => q.correct === i).length);
    for (const c of counts) assert.ok(c >= bank.length / 4 - 1 && c <= bank.length / 4 + 1, `uneven positions: ${counts}`);
  }
});

test('no question text is repeated and every ID is unique', () => {
  assert.equal(new Set(all.map(q => q.id)).size, all.length);
  const texts = all.map(q => `${q.topic}|${q.text}|${[...q.options].sort().join('/')}`);
  assert.equal(new Set(texts).size, texts.length);
});

test('every challenge question has its own Russian and Uzbek explanation', () => {
  const generic = new Set(questions.flatMap(q => [q.explanation.ru, q.explanation.uz]));
  for (const q of challengeQuestions) {
    assert.ok(q.explanation.ru && !generic.has(q.explanation.ru), `${q.id} ru is the generic tag text`);
    assert.ok(q.explanation.uz && !generic.has(q.explanation.uz), `${q.id} uz is the generic tag text`);
  }
});
