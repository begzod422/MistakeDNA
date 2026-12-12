import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import {normalizePostgresConnectionString} from '../src/postgres-connection.js';

const EXPECTED_DATABASE = 'mistakedna_postgres';
const EXPECTED_TABLES = [
  'mdna_schema_migrations',
  'mdna_migration_runs',
  'mdna_users',
  'mdna_questions',
  'mdna_attempts',
  'mdna_classes',
  'mdna_assignments',
  'mdna_teacher_notes',
  'mdna_teacher_tests',
  'mdna_review_schedules',
  'mdna_telegram_links',
  'mdna_exam_sessions',
  'mdna_live_sessions',
  'mdna_chat_messages',
  'mdna_question_reports',
  'mdna_placement_attempts',
  'mdna_detective_reviews',
  'mdna_language_submissions',
  'mdna_lesson_plans',
  'mdna_question_reviews',
  'mdna_courses',
  'mdna_support_tickets',
];

const rawUrl = process.env.DATABASE_URL?.trim();
if (!rawUrl) {
  console.error('DATABASE_URL is not configured. Nothing was changed.');
  process.exit(1);
}

let connectionString;
try {
  connectionString = normalizePostgresConnectionString(rawUrl);
} catch {
  console.error('DATABASE_URL format is invalid. Nothing was changed.');
  process.exit(1);
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(scriptDir, '../migrations/postgres/001_legacy_compat_schema.sql');
const sql = await fs.readFile(schemaPath, 'utf8');
const sqlWithoutComments = sql.replace(/^\s*--.*$/gm, '');
if (/\b(DROP|TRUNCATE|DELETE|UPDATE|INSERT|ALTER)\b/i.test(sqlWithoutComments)) {
  console.error('Schema file contains a non-creation statement. Refusing to run.');
  process.exit(1);
}
if (!/^\s*BEGIN\s*;/i.test(sqlWithoutComments) || !/COMMIT\s*;\s*$/i.test(sqlWithoutComments)) {
  console.error('Schema file is not wrapped in a transaction. Refusing to run.');
  process.exit(1);
}

const { Client } = pg;
const client = new Client({
  connectionString,
  connectionTimeoutMillis: 10000,
  query_timeout: 30000,
  statement_timeout: 30000,
  application_name: 'mistakedna_schema_setup',
});

try {
  await client.connect();
  const identity = await client.query(
    'SELECT current_database() AS database_name, current_schema() AS schema_name'
  );
  const { database_name: databaseName, schema_name: schemaName } = identity.rows[0];

  console.log(`Connected to database: ${databaseName}; schema: ${schemaName}`);
  if (databaseName !== EXPECTED_DATABASE) {
    throw new Error(`Safety check failed: expected database ${EXPECTED_DATABASE}, received ${databaseName}`);
  }
  if (schemaName !== 'public') {
    throw new Error(`Safety check failed: expected schema public, received ${schemaName}`);
  }

  const existing = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name"
  );
  if (existing.rows.length > 0) {
    console.error('Refusing to run because public already contains tables:');
    for (const row of existing.rows) console.error(`- ${row.table_name}`);
    console.error('No schema changes were made. Inspect the database before proceeding.');
    process.exitCode = 2;
  } else {
    console.log('Preflight passed: public schema has no base tables.');
    console.log('Applying the reviewed compatibility schema (22 empty tables and indexes)...');
    await client.query(sql);

    const created = await client.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY table_name"
    );
    const actual = created.rows.map(row => row.table_name);
    const missing = EXPECTED_TABLES.filter(name => !actual.includes(name));
    const unexpected = actual.filter(name => !EXPECTED_TABLES.includes(name));
    if (missing.length || unexpected.length || actual.length !== EXPECTED_TABLES.length) {
      throw new Error(`Post-apply verification failed (found ${actual.length} tables; expected ${EXPECTED_TABLES.length}; missing ${missing.length}; unexpected ${unexpected.length})`);
    }

    let nonEmpty = [];
    for (const table of EXPECTED_TABLES) {
      const count = await client.query(`SELECT COUNT(*)::bigint AS count FROM public."${table}"`);
      if (count.rows[0].count !== '0') nonEmpty.push(table);
    }
    if (nonEmpty.length) {
      throw new Error(`Post-apply verification found non-empty tables: ${nonEmpty.join(', ')}`);
    }

    console.log('✅ Schema created and verified.');
    console.log('✅ Exactly 22 expected tables exist in public.');
    console.log('✅ All 22 tables contain zero rows.');
    console.log('✅ No MongoDB data was read, changed, or deleted.');
  }
} catch (error) {
  console.error('❌ PostgreSQL schema setup failed.');
  console.error('ℹ️', String(error.code || error.message || 'unknown error').replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[redacted]'));
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
