import mongoose from 'mongoose';
import pg from 'pg';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { connectMongoWithDnsFallback } from '../src/mongo-dns.js';
import { normalizePostgresConnectionString } from '../src/postgres-connection.js';
import {
  LEGACY_COLLECTIONS,
  META_TABLES,
  tableForCollection,
  mapLegacyDocument,
  digestRows,
} from '../src/migration-utils.js';
import {
  mapAndValidateSource,
  assertEmptyTarget,
  verifyTargetAgainstSource,
  assertTargetRelationships,
  assertApprovedDryRunReport,
} from '../src/migration-copy-utils.js';

const EXPECTED_SOURCE_DATABASE = 'test';
const EXPECTED_TARGET_DATABASE = 'mistakedna_postgres';
const EXPECTED_SCHEMA = 'public';
const EXPECTED_TABLES = [...META_TABLES, ...LEGACY_COLLECTIONS.map(tableForCollection)];
const mongoUri = process.env.MONGO_URI?.trim();
const rawPostgresUrl = process.env.DATABASE_URL?.trim();
const { Pool } = pg;

function safeError(error) {
  return String(error?.code || error?.message || 'unknown error')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[redacted]')
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[redacted]');
}

function makePostgresUrl(value) {
  return normalizePostgresConnectionString(value);
}

async function loadSourceDocuments() {
  const documents = new Map();
  for (const name of LEGACY_COLLECTIONS) {
    documents.set(name, await mongoose.connection.db.collection(name).find({}).toArray());
  }
  return documents;
}

async function inspectTarget(pool) {
  const identity = await pool.query('SELECT current_database() AS database_name, current_schema() AS schema_name');
  const databaseName = identity.rows[0]?.database_name;
  const schemaName = identity.rows[0]?.schema_name;
  if (databaseName !== EXPECTED_TARGET_DATABASE) {
    throw new Error(`Target database safety check failed: expected ${EXPECTED_TARGET_DATABASE}, received ${databaseName || '(unknown)'}`);
  }
  if (schemaName !== EXPECTED_SCHEMA) {
    throw new Error(`Target schema safety check failed: expected ${EXPECTED_SCHEMA}, received ${schemaName || '(unknown)'}`);
  }

  const listed = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
  const present = new Set(listed.rows.map(row => row.table_name));
  const missing = EXPECTED_TABLES.filter(name => !present.has(name));
  const unexpected = [...present].filter(name => !EXPECTED_TABLES.includes(name));
  if (missing.length || unexpected.length) {
    throw new Error(`Target schema mismatch: missing=${missing.length}, unexpected=${unexpected.length}`);
  }
  return { databaseName, schemaName };
}

async function readTargetCounts(client) {
  const counts = {};
  for (const name of LEGACY_COLLECTIONS) {
    const table = tableForCollection(name);
    const result = await client.query(`SELECT COUNT(*)::bigint AS count FROM public."${table}"`);
    counts[name] = Number(result.rows[0].count);
  }
  for (const name of META_TABLES) {
    const result = await client.query(`SELECT COUNT(*)::bigint AS count FROM public."${name}"`);
    counts[name] = Number(result.rows[0].count);
  }
  return counts;
}

async function readTargetRows(client) {
  const rowsByCollection = new Map();
  const documentsByCollection = new Map();
  for (const name of LEGACY_COLLECTIONS) {
    const table = tableForCollection(name);
    const result = await client.query(`SELECT id, payload FROM public."${table}" ORDER BY id`);
    const rows = result.rows.map(row => ({ id: String(row.id), payload: row.payload }));
    rowsByCollection.set(name, rows);
    documentsByCollection.set(name, rows.map(row => ({ _id: row.id, ...(row.payload || {}) })));
  }
  return { rowsByCollection, documentsByCollection };
}

async function loadLatestApprovedDryRun() {
  const outputDir = path.join(os.homedir(), 'Documents', 'MistakeDNA-Migration');
  const files = (await fs.readdir(outputDir)).filter(name => /^migration-dry-run-.*\.json$/i.test(name)).sort();
  if (!files.length) throw new Error('No local migration dry-run report found. Run npm run migration:dry-run -w backend first.');
  const latest = path.join(outputDir, files[files.length - 1]);
  const report = JSON.parse(await fs.readFile(latest, 'utf8'));
  const generatedAt = new Date(report.generatedAt);
  if (!Number.isFinite(generatedAt.getTime()) || Date.now() - generatedAt.getTime() > 24 * 60 * 60 * 1000 || generatedAt.getTime() > Date.now() + 5 * 60 * 1000) {
    throw new Error('The latest migration dry-run report is older than 24 hours or has an invalid timestamp. Run it again before copying.');
  }
  return { report, reportPath: latest };
}

async function writeReport(report) {
  const outputDir = path.join(os.homedir(), 'Documents', 'MistakeDNA-Migration');
  await fs.mkdir(outputDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(outputDir, `migration-copy-${stamp}.json`);
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });
  return reportPath;
}

async function main() {
  console.log('🚚 MistakeDNA v1.9.0 — MongoDB → PostgreSQL TEST COPY');
  console.log('Writes only to the approved PostgreSQL database. MongoDB is read-only and remains unchanged.');
  console.log('This is not a production cutover. Existing PostgreSQL target data causes an immediate abort.');

  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) throw new Error('MONGO_URI is missing or has an invalid scheme.');
  if (!rawPostgresUrl) throw new Error('DATABASE_URL is not configured.');
  const postgresUrl = makePostgresUrl(rawPostgresUrl);
  const pool = new Pool({ connectionString: postgresUrl, max: 2, connectionTimeoutMillis: 12000, idleTimeoutMillis: 1000, application_name: 'mistakedna_migration_test_copy' });
  let mongoConnected = false;
  let client;
  let transactionStarted = false;
  let commitAttempted = false;

  try {
    await connectMongoWithDnsFallback(mongoUri, {
      connect: uri => mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, readPreference: 'primary' }),
      disconnect: () => mongoose.disconnect(),
    });
    mongoConnected = true;
    if (mongoose.connection.name !== EXPECTED_SOURCE_DATABASE) {
      throw new Error(`Source database safety check failed: expected ${EXPECTED_SOURCE_DATABASE}, received ${mongoose.connection.name || '(unknown)'}`);
    }

    await pool.query('SELECT 1');
    const targetIdentity = await inspectTarget(pool);

    console.log('\nReading and validating all 20 MongoDB collections...');
    const sourceDocuments = await loadSourceDocuments();
    const source = mapAndValidateSource(sourceDocuments);
    const approvedDryRun = await loadLatestApprovedDryRun();
    assertApprovedDryRunReport(approvedDryRun.report, source);
    console.log(`✅ Source validated: ${source.totalDocuments} documents; 0 invalid mappings; 0 dangling references.`);
    console.log(`✅ Source content matches the approved dry-run report (${path.basename(approvedDryRun.reportPath)}).`);

    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    // Prevent two copies from running concurrently through this runner.
    await client.query('SELECT pg_advisory_xact_lock(20261206, 1901)');
    const lockList = EXPECTED_TABLES.map(name => `public.\"${name}\"`).join(', ');
    await client.query(`LOCK TABLE ${lockList} IN ACCESS EXCLUSIVE MODE`);

    const currentTargetCounts = await readTargetCounts(client);
    assertEmptyTarget(currentTargetCounts);
    console.log('✅ Target safety check passed: all 20 data tables and both metadata tables are empty.');

    let insertedTotal = 0;
    for (const name of LEGACY_COLLECTIONS) {
      const table = tableForCollection(name);
      const rows = source.mapped.get(name) || [];
      for (const row of rows) {
        await client.query(
          `INSERT INTO public."${table}" (id, payload) VALUES ($1, $2::jsonb)`,
          [row.id, JSON.stringify(row.payload)],
        );
        insertedTotal += 1;
      }
      console.log(`  ${name}: ${rows.length}`);
    }

    console.log('\nVerifying inserted rows and relationships before commit...');
    const { rowsByCollection: targetRows, documentsByCollection: targetDocuments } = await readTargetRows(client);
    const collectionResults = verifyTargetAgainstSource(source.mapped, targetRows);
    const targetRelationshipResults = assertTargetRelationships(targetDocuments);
    const postCopyCounts = await readTargetCounts(client);
    for (const name of LEGACY_COLLECTIONS) {
      const expected = source.counts[name];
      if (postCopyCounts[name] !== expected) throw new Error(`Post-copy count mismatch in ${name}; transaction must be rolled back.`);
    }
    for (const name of META_TABLES) {
      if (postCopyCounts[name] !== 0) throw new Error(`Unexpected metadata rows in ${name}; transaction must be rolled back.`);
    }

    // Re-read MongoDB before committing. If source data changed during copy, rollback.
    const sourceDocumentsAfter = await loadSourceDocuments();
    const sourceAfter = mapAndValidateSource(sourceDocumentsAfter);
    for (const name of LEGACY_COLLECTIONS) {
      if (sourceAfter.sourceDigests[name] !== source.sourceDigests[name]) {
        throw new Error(`MongoDB source changed during copy in ${name}; transaction must be rolled back and the migration re-audited.`);
      }
    }

    const totalTarget = LEGACY_COLLECTIONS.reduce((sum, name) => sum + postCopyCounts[name], 0);
    if (insertedTotal !== 102 || totalTarget !== 102) throw new Error(`Final total mismatch: inserted=${insertedTotal}, target=${totalTarget}.`);

    commitAttempted = true;
    await client.query('COMMIT');
    transactionStarted = false;

    const report = {
      reportType: 'MistakeDNA v1.9.0 MongoDB to PostgreSQL test-copy report',
      mode: 'TEST_COPY_VERIFIED',
      generatedAt: new Date().toISOString(),
      sourceDatabase: EXPECTED_SOURCE_DATABASE,
      targetDatabase: targetIdentity.databaseName,
      targetSchema: targetIdentity.schemaName,
      totalDocumentsCopied: insertedTotal,
      sourceRoleCounts: source.roleCounts,
      metadataTablesRemainEmpty: true,
      collections: collectionResults,
      sourceRelationships: source.relationships,
      targetRelationships: targetRelationshipResults,
      verification: {
        rowCountsMatch: true,
        perCollectionSha256DigestsMatch: true,
        danglingReferences: 0,
        sourceUnchangedDuringCopy: true,
        mongoDbModified: false,
        productionCutoverPerformed: false,
      },
      privacy: 'No raw document values, email addresses, password hashes, MongoDB IDs, message text, or connection strings are included.',
    };
    let reportPath = null;
    try { reportPath = await writeReport(report); }
    catch { console.error('⚠️ Copy committed, but local report could not be written. Run the read-only post-copy dry-run to recreate verification.'); }

    console.log('\n✅ TEST COPY COMMITTED AND VERIFIED.');
    console.log(`Documents copied: ${insertedTotal}`);
    console.log('Per-collection counts and SHA-256 digests: MATCH');
    console.log('Dangling references: 0');
    console.log('MongoDB source: unchanged');
    console.log('Production application: still uses its existing storage configuration');
    if (reportPath) console.log(`Report: ${reportPath}`);
    console.log('⚠️ Do not enable STORAGE_DRIVER=postgres or switch production yet.');
  } catch (error) {
    if (commitAttempted) {
      console.error('⚠️ COMMIT result may be unknown. Do not rerun; inspect PostgreSQL row counts and digests first.');
    } else if (transactionStarted && client) {
      await client.query('ROLLBACK').catch(() => {});
      transactionStarted = false;
      console.error('↩️ PostgreSQL transaction rolled back.');
    }
    console.error('❌ Test copy did not complete.');
    console.error('ℹ️', safeError(error));
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end().catch(() => {});
    if (mongoConnected || mongoose.connection.readyState !== 0) await mongoose.disconnect().catch(() => {});
  }
}

await main();
