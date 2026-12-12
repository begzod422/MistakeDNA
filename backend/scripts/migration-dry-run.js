import 'dotenv/config';
import mongoose from 'mongoose';
import pg from 'pg';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectMongoWithDnsFallback } from '../src/mongo-dns.js';
import { normalizePostgresConnectionString } from '../src/postgres-connection.js';
import {
  LEGACY_COLLECTIONS,
  META_TABLES,
  tableForCollection,
  mapLegacyDocument,
  digestRows,
  inspectRelationships,
  duplicateGroupCount,
} from '../src/migration-utils.js';

const EXPECTED_SOURCE_DATABASE = process.env.MIGRATION_EXPECTED_SOURCE_DB?.trim() || 'test';
const EXPECTED_TARGET_DATABASE = process.env.MIGRATION_EXPECTED_TARGET_DB?.trim() || 'mistakedna_postgres';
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

async function main() {
  console.log('🔎 MistakeDNA v1.9.0 — migration runner (DRY RUN / READ-ONLY)');
  console.log('Reads every source document and target ID/payload. Does not INSERT, UPDATE, DELETE, CREATE, ALTER, or copy records.');

  if (!mongoUri || !/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) throw new Error('MONGO_URI is missing or has an invalid scheme.');
  if (!rawPostgresUrl) throw new Error('DATABASE_URL is not configured.');
  const postgresUrl = makePostgresUrl(rawPostgresUrl);

  const pool = new Pool({ connectionString: postgresUrl, max: 2, connectionTimeoutMillis: 12000, idleTimeoutMillis: 1000, application_name: 'mistakedna_migration_dry_run' });
  let mongoConnected = false;
  try {
    await connectMongoWithDnsFallback(mongoUri, {
      connect: uri => mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 }),
      disconnect: () => mongoose.disconnect(),
    });
    mongoConnected = true;

    const pgIdentity = await pool.query('SELECT current_database() AS database_name, current_schema() AS schema_name');
    const sourceDatabase = mongoose.connection.name;
    const targetDatabase = pgIdentity.rows[0]?.database_name;
    const targetSchema = pgIdentity.rows[0]?.schema_name;
    if (sourceDatabase !== EXPECTED_SOURCE_DATABASE) throw new Error(`Source database safety check failed: expected ${EXPECTED_SOURCE_DATABASE}, received ${sourceDatabase || '(unknown)'}`);
    if (targetDatabase !== EXPECTED_TARGET_DATABASE) throw new Error(`Target database safety check failed: expected ${EXPECTED_TARGET_DATABASE}, received ${targetDatabase || '(unknown)'}`);
    if (targetSchema !== 'public') throw new Error(`Target schema safety check failed: expected public, received ${targetSchema || '(unknown)'}`);

    const listed = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
    const presentTables = new Set(listed.rows.map(row => row.table_name));
    const missingTables = EXPECTED_TABLES.filter(table => !presentTables.has(table));
    const unexpectedTables = [...presentTables].filter(table => !EXPECTED_TABLES.includes(table));
    if (missingTables.length) throw new Error(`PostgreSQL compatibility schema incomplete; missing ${missingTables.length} expected tables.`);

    const collectionDocuments = new Map();
    const collectionPlans = [];
    let totalSource = 0;
    let totalTarget = 0;
    let totalInvalid = 0;
    let totalIdCollisions = 0;
    let totalTargetRows = 0;

    for (const name of LEGACY_COLLECTIONS) {
      const table = tableForCollection(name);
      const docs = await mongoose.connection.db.collection(name).find({}).toArray();
      collectionDocuments.set(name, docs);
      const sourceRows = [];
      const ids = new Set();
      const errors = [];
      for (const doc of docs) {
        try {
          const row = mapLegacyDocument(doc);
          if (ids.has(row.id)) errors.push('duplicate_stringified_id');
          ids.add(row.id);
          sourceRows.push(row);
        } catch (error) {
          errors.push(error.message);
        }
      }

      const targetResult = await pool.query(`SELECT id, payload FROM public."${table}" ORDER BY id`);
      const targetIds = new Set();
      const targetRows = [];
      for (const row of targetResult.rows) {
        const id = String(row.id);
        if (targetIds.has(id)) errors.push('duplicate_target_id');
        targetIds.add(id);
        targetRows.push({ id, payload: row.payload });
      }
      let idCollisions = 0;
      for (const id of ids) if (targetIds.has(id)) idCollisions += 1;

      const sourceDigest = digestRows(sourceRows);
      const targetDigest = digestRows(targetRows);
      const countMatches = sourceRows.length === targetRows.length;
      const digestMatches = countMatches && sourceDigest === targetDigest;
      const targetEmpty = targetRows.length === 0;
      const invalidCount = errors.length;

      collectionPlans.push({
        collection: name,
        table,
        sourceDocuments: docs.length,
        sourceMappableRows: sourceRows.length,
        targetRows: targetRows.length,
        sourceDigestSha256: sourceDigest,
        targetDigestSha256: targetDigest,
        countsMatch: countMatches,
        contentDigestMatches: digestMatches,
        targetEmpty,
        idCollisions,
        invalidDocuments: invalidCount,
        errorCategories: [...new Set(errors.map(error => error === 'duplicate_stringified_id' || error === 'duplicate_target_id' ? error : 'mapping_or_jsonb_validation_error'))],
      });
      totalSource += docs.length;
      totalTarget += targetRows.length;
      totalInvalid += invalidCount;
      totalIdCollisions += idCollisions;
      totalTargetRows += targetRows.length;
    }

    const relationships = inspectRelationships(collectionDocuments);
    const danglingReferences = relationships.reduce((sum, item) => sum + item.dangling, 0);
    const users = collectionDocuments.get('users') || [];
    const classes = collectionDocuments.get('classes') || [];
    const duplicateEmails = duplicateGroupCount(users.map(user => user.email));
    const duplicateJoinCodes = duplicateGroupCount(classes.map(item => item.joinCode));
    const userRoleCounts = {};
    for (const user of users) {
      const role = typeof user.role === 'string' && user.role.trim() ? user.role.trim() : '(missing)';
      userRoleCounts[role] = (userRoleCounts[role] || 0) + 1;
    }

    const blockers = [];
    if (missingTables.length) blockers.push('missing_target_tables');
    if (unexpectedTables.length) blockers.push('unexpected_target_tables');
    if (totalInvalid) blockers.push('invalid_source_documents');
    if (danglingReferences) blockers.push('dangling_source_references');
    if (duplicateEmails) blockers.push('duplicate_normalized_emails');
    if (duplicateJoinCodes) blockers.push('duplicate_class_join_codes');
    if (totalIdCollisions) blockers.push('target_id_collisions');
    if (totalTargetRows > 0) blockers.push('target_contains_existing_rows');

    const report = {
      reportType: 'MistakeDNA v1.9.0 MongoDB to PostgreSQL migration dry-run',
      mode: 'READ_ONLY_DRY_RUN',
      generatedAt: new Date().toISOString(),
      sourceDatabase,
      targetDatabase,
      targetSchema,
      sourceCollections: LEGACY_COLLECTIONS.length,
      expectedTargetTables: EXPECTED_TABLES.length,
      presentExpectedTables: EXPECTED_TABLES.length - missingTables.length,
      missingTables,
      unexpectedTables,
      totals: {
        sourceDocuments: totalSource,
        sourceMappableRows: collectionPlans.reduce((sum, item) => sum + item.sourceMappableRows, 0),
        targetRows: totalTarget,
        invalidDocuments: totalInvalid,
        targetIdCollisions: totalIdCollisions,
        danglingReferences,
        duplicateNormalizedEmailGroups: duplicateEmails,
        duplicateClassJoinCodeGroups: duplicateJoinCodes,
      },
      sourceUserRoleCounts: userRoleCounts,
      relationships,
      collections: collectionPlans,
      blockers,
      decision: blockers.length ? 'BLOCKED_NO_DATA_WRITTEN' : 'DRY_RUN_READY_FOR_SEPARATE_COPY_APPROVAL',
      privacy: 'No raw document values, emails, password hashes, message text, MongoDB IDs, or connection strings are included. SHA-256 digests are aggregate migration verification values.',
      limitations: [
        'This is a read-only plan and data-shape validation, not a migration.',
        'No INSERT, UPDATE, DELETE, CREATE, ALTER, COPY, or bulkWrite operation is issued.',
        'A passing dry run does not itself authorize or perform a data copy.',
        'A post-copy row-by-row digest and relationship verification is still required before production cutover.',
      ],
    };

    const outputDir = path.join(os.homedir(), 'Documents', 'MistakeDNA-Migration');
    await fs.mkdir(outputDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportPath = path.join(outputDir, `migration-dry-run-${stamp}.json`);
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });

    console.log('\nCollection                 MongoDB     PostgreSQL  Mapping  Digest');
    console.log('------------------------------------------------------------------');
    for (const item of collectionPlans) {
      console.log(`${item.collection.padEnd(26)} ${String(item.sourceDocuments).padStart(7)} ${String(item.targetRows).padStart(12)}  ${item.invalidDocuments ? 'BLOCKED' : 'OK'.padEnd(7)}  ${item.contentDigestMatches ? 'MATCH' : item.targetEmpty ? 'SOURCE BASELINE' : 'DIFF'}`);
    }
    console.log('------------------------------------------------------------------');
    console.log(`TOTAL${''.padEnd(21)} ${String(totalSource).padStart(7)} ${String(totalTarget).padStart(12)}`);
    console.log(`Expected tables: ${EXPECTED_TABLES.length}; present expected: ${EXPECTED_TABLES.length - missingTables.length}; missing: ${missingTables.length}; unexpected: ${unexpectedTables.length}`);
    console.log(`Invalid source documents: ${totalInvalid}`);
    console.log(`Target ID collisions: ${totalIdCollisions}`);
    console.log(`Dangling references: ${danglingReferences}`);
    console.log(`Duplicate email groups: ${duplicateEmails}; duplicate class-code groups: ${duplicateJoinCodes}`);
    console.log(`Source roles: ${JSON.stringify(userRoleCounts)}`);
    console.log(`Dry-run decision: ${report.decision}`);
    console.log(`Report: ${reportPath}`);
    console.log('✅ DRY RUN finished. No MongoDB or PostgreSQL rows were modified.');

    if (blockers.length) process.exitCode = 2;
  } finally {
    await pool.end().catch(() => {});
    if (mongoConnected || mongoose.connection.readyState !== 0) await mongoose.disconnect().catch(() => {});
  }
}

try {
  await main();
} catch (error) {
  console.error('❌ Migration dry-run failed. No source or target rows were modified.');
  console.error('ℹ️', safeError(error));
  process.exitCode = 1;
}
