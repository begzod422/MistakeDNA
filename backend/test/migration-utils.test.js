import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_COLLECTIONS,
  META_TABLES,
  tableForCollection,
  mapLegacyDocument,
  digestRows,
  inspectRelationships,
  duplicateGroupCount,
  stableStringify,
} from '../src/migration-utils.js';

test('migration inventory contains 20 legacy collections and 2 metadata tables', () => {
  assert.equal(LEGACY_COLLECTIONS.length, 20);
  assert.equal(META_TABLES.length, 2);
  assert.equal(tableForCollection('teacherNotes'), 'mdna_teacher_notes');
  assert.equal(tableForCollection('supportTickets'), 'mdna_support_tickets');
  assert.throws(() => tableForCollection('unexpected'), /Unknown legacy collection/);
});

test('legacy document maps string _id to id and removes root _id from JSONB payload', () => {
  const mapped = mapLegacyDocument({ _id: 'u1', name: 'Student', classIds: ['c1'] });
  assert.deepEqual(mapped, { id: 'u1', payload: { name: 'Student', classIds: ['c1'] } });
});

test('mapping rejects non-string IDs and mismatching id/_id', () => {
  assert.throws(() => mapLegacyDocument({ _id: 123, name: 'x' }), /not a string/);
  assert.throws(() => mapLegacyDocument({ _id: 'a', id: 'b' }), /disagree/);
  assert.throws(() => mapLegacyDocument({ name: 'missing id' }), /no usable _id/);
});

test('stable JSON digest is independent of object property order', () => {
  assert.equal(stableStringify({ b: 2, a: 1 }), stableStringify({ a: 1, b: 2 }));
  const a = [{ id: '2', payload: { b: 2, a: 1 } }, { id: '1', payload: { value: true } }];
  const b = [{ id: '1', payload: { value: true } }, { id: '2', payload: { a: 1, b: 2 } }];
  assert.equal(digestRows(a), digestRows(b));
});

test('relationship inspection detects no broken user/class/attempt references', () => {
  const data = new Map([
    ['users', [{ _id: 'u1', classIds: ['c1'] }]],
    ['classes', [{ _id: 'c1', teacherId: 'u1' }]],
    ['attempts', [{ _id: 'a1', userId: 'u1', assignmentId: null }]],
    ...LEGACY_COLLECTIONS.filter(name => !['users', 'classes', 'attempts'].includes(name)).map(name => [name, []]),
  ]);
  const relations = inspectRelationships(data);
  assert.equal(relations.reduce((sum, item) => sum + item.dangling, 0), 0);
  assert.equal(relations.find(item => item.sourceCollection === 'attempts' && item.field === 'assignmentId').empty, 1);
});

test('duplicate group count normalizes case and whitespace without exposing values', () => {
  assert.equal(duplicateGroupCount(['A@EXAMPLE.COM', ' a@example.com ', 'b@example.com']), 1);
});
