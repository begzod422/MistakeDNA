import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePostgresConnectionString} from '../src/postgres-connection.js';

test('adds verified TLS mode when Render URL has no sslmode', () => {
  const value = normalizePostgresConnectionString('postgresql://user:pass@example.render.com:5432/mistakedna');
  const parsed = new URL(value);
  assert.equal(parsed.searchParams.get('sslmode'), 'verify-full');
});

test('normalizes legacy require alias to explicit verify-full', () => {
  const value = normalizePostgresConnectionString('postgres://user:pass@example.render.com/db?sslmode=require');
  assert.equal(new URL(value).searchParams.get('sslmode'), 'verify-full');
});

test('retains explicit disabled TLS for a local developer database', () => {
  const value = normalizePostgresConnectionString('postgres://user:pass@127.0.0.1:5432/dev?sslmode=disable');
  assert.equal(new URL(value).searchParams.get('sslmode'), 'disable');
});

test('rejects non-PostgreSQL schemes', () => {
  assert.throws(() => normalizePostgresConnectionString('mongodb://localhost/db'), /postgres/);
});

test('rejects empty and malformed connection strings', () => {
  assert.throws(() => normalizePostgresConnectionString(''), /DATABASE_URL/);
  assert.throws(() => normalizePostgresConnectionString('not-a-url'), /valid URL/);
});
