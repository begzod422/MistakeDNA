import test from 'node:test';
import assert from 'node:assert/strict';
import {errorInLanguage,tExtra} from '../lib/copy.js';

test('known server errors are translated, not replaced by the generic message', () => {
  const generic = errorInLanguage('zzz qqq', 'ru');
  for (const message of ['Account suspended', 'Exam expired', 'Session ended', 'Already completed', 'Invalid code', 'Premium Zone requires Premium, Pro, or Elite.']) {
    for (const locale of ['ru', 'uz']) {
      const text = errorInLanguage(message, locale);
      assert.notEqual(text, message);
      assert.notEqual(text, errorInLanguage('zzz qqq', locale));
    }
    assert.notEqual(errorInLanguage(message, 'ru'), generic);
  }
});

test('quota messages with changing numbers are translated by prefix', () => {
  const text = errorInLanguage('Monthly answer limit reached for Free: 100/100. Upgrade your plan to continue.', 'ru');
  assert.match(text, /Лимит ответов/);
  assert.match(errorInLanguage('AI monthly limit reached for Free. Upgrade your plan to continue.', 'uz'), /AI/);
});

test('English text with brackets is not shown raw in other languages', () => {
  assert.notEqual(errorInLanguage('Something odd (code 7)', 'ru'), 'Something odd (code 7)');
});

test('dashboard and assignment form labels exist in every language', () => {
  for (const locale of ['ru', 'uz', 'en']) {
    for (const key of ['dashboardMore', 'dashboardMoreHint', 'assignmentTitle', 'topic']) {
      assert.notEqual(tExtra(locale, key), key, `${locale}.${key} is missing`);
    }
  }
});
