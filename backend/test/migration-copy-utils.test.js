import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPROVED_SOURCE_COUNTS,
  mapAndValidateSource,
  assertEmptyTarget,
  verifyTargetAgainstSource,
  assertApprovedDryRunReport,
} from '../src/migration-copy-utils.js';
import { LEGACY_COLLECTIONS, digestRows } from '../src/migration-utils.js';

function emptyCollectionMap() {
  return new Map(LEGACY_COLLECTIONS.map(name => [name, []]));
}

function approvedSource() {
  const docs = emptyCollectionMap();
  docs.set('users', [
    { _id: 'u1', name: 'Student 1', email: 's1@example.invalid', passwordHash: 'hash-1', role: 'student', classIds: [] },
    { _id: 'u2', name: 'Student 2', email: 's2@example.invalid', passwordHash: 'hash-2', role: 'student', classIds: [] },
    { _id: 'u3', name: 'Student 3', email: 's3@example.invalid', passwordHash: 'hash-3', role: 'student', classIds: [] },
    { _id: 'u4', name: 'Student 4', email: 's4@example.invalid', passwordHash: 'hash-4', role: 'student', classIds: [] },
    { _id: 'u5', name: 'Student 5', email: 's5@example.invalid', passwordHash: 'hash-5', role: 'student', classIds: [] },
    { _id: 't1', name: 'Teacher', email: 'teacher@example.invalid', passwordHash: 'hash-t', role: 'teacher', classIds: [] },
  ]);
  docs.set('questions', Array.from({ length: 90 }, (_, i) => ({ _id: `q${i}`, topic: 'grammar', text: `Q${i}`, options: ['a', 'b'], correct: 0, tag: 'x', explanation: {}, difficulty: 'easy' })));
  docs.set('attempts', [
    { _id: 'a1', userId: 'u1', topic: 'grammar', score: 1, total: 1, results: [], createdAt: '2026-01-01T00:00:00.000Z', assignmentId: null },
    { _id: 'a2', userId: 'u2', topic: 'grammar', score: 1, total: 1, results: [], createdAt: '2026-01-01T00:00:00.000Z', assignmentId: null },
    { _id: 'a3', userId: 'u3', topic: 'grammar', score: 1, total: 1, results: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { _id: 'a4', userId: 'u4', topic: 'grammar', score: 1, total: 1, results: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { _id: 'a5', userId: 'u5', topic: 'grammar', score: 1, total: 1, results: [], createdAt: '2026-01-01T00:00:00.000Z' },
  ]);
  docs.set('classes', [{ _id: 'c1', name: 'Class', joinCode: 'JOIN1', teacherId: 't1', createdAt: '2026-01-01T00:00:00.000Z' }]);
  return docs;
}

test('approved source baseline accepts exactly 102 audited documents', () => {
  const result = mapAndValidateSource(approvedSource());
  assert.equal(result.totalDocuments, 102);
  assert.equal(result.counts.users, 6);
  assert.equal(result.counts.questions, 90);
  assert.equal(result.counts.attempts, 5);
});

test('source count drift blocks the copy', () => {
  const docs = approvedSource();
  docs.get('users').push({ _id: 'u7', name: 'Extra', email: 'extra@example.invalid', passwordHash: 'h', role: 'student', classIds: [] });
  assert.throws(() => mapAndValidateSource(docs), /Source changed since approved dry-run/);
});

test('source role drift blocks the copy', () => {
  const docs = approvedSource();
  docs.get('users')[0].role = 'admin';
  assert.throws(() => mapAndValidateSource(docs), /role counts changed/);
});

test('duplicate email groups block the copy', () => {
  const docs = approvedSource();
  docs.get('users')[1].email = docs.get('users')[0].email.toUpperCase();
  assert.throws(() => mapAndValidateSource(docs), /Duplicate normalized email/);
});

test('non-empty PostgreSQL target blocks rather than overwriting', () => {
  assert.throws(() => assertEmptyTarget({ users: 1, questions: 0 }), /Target is not empty/);
});

test('post-copy verification requires matching counts and digest', () => {
  const sourceRows = [{ id: 'u1', payload: { email: 'student@example.invalid', role: 'student' } }];
  const targetRows = [{ id: 'u1', payload: { role: 'student', email: 'student@example.invalid' } }];
  assert.equal(verifyTargetAgainstSource(new Map([['users', sourceRows], ...LEGACY_COLLECTIONS.filter(n => n !== 'users').map(n => [n, []])]), new Map([['users', targetRows], ...LEGACY_COLLECTIONS.filter(n => n !== 'users').map(n => [n, []])])).length, LEGACY_COLLECTIONS.length);
  assert.equal(digestRows(sourceRows), digestRows(targetRows));
});

// Guard against accidental changes to the fixed baseline in this tool patch.
test('approved source counts total 102', () => {
  assert.equal(Object.values(APPROVED_SOURCE_COUNTS).reduce((sum, n) => sum + n, 0), 102);
});


test('approved dry-run report must match exact source content and empty target', () => {
  const sourceDocs = approvedSource();
  const source = mapAndValidateSource(sourceDocs);
  const report = {
    reportType: 'MistakeDNA v1.9.0 MongoDB to PostgreSQL migration dry-run',
    mode: 'READ_ONLY_DRY_RUN',
    decision: 'DRY_RUN_READY_FOR_SEPARATE_COPY_APPROVAL',
    sourceDatabase: 'test',
    targetDatabase: 'mistakedna_postgres',
    targetSchema: 'public',
    totals: { sourceDocuments: 102, targetRows: 0 },
    blockers: [],
    collections: LEGACY_COLLECTIONS.map(collection => ({
      collection,
      sourceDocuments: source.counts[collection],
      sourceMappableRows: source.counts[collection],
      sourceDigestSha256: source.sourceDigests[collection],
      targetRows: 0,
      targetEmpty: true,
      invalidDocuments: 0,
      idCollisions: 0,
    })),
  };
  assert.equal(assertApprovedDryRunReport(report, source), true);
  report.collections[0].sourceDigestSha256 = 'wrong';
  assert.throws(() => assertApprovedDryRunReport(report, source), /contents changed/);
});

test('source user missing password hash is rejected', () => {
  const docs = approvedSource();
  delete docs.get('users')[0].passwordHash;
  assert.throws(() => mapAndValidateSource(docs), /User integrity check failed/);
});
