import 'dotenv/config';
import mongoose from 'mongoose';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { connectMongoWithDnsFallback } from '../src/mongo-dns.js';

const collections = [
  'users', 'questions', 'attempts', 'classes', 'assignments', 'teacherNotes',
  'teacherTests', 'reviewSchedules', 'telegramLinks', 'examSessions',
  'liveSessions', 'chatMessages', 'questionReports', 'placementAttempts',
  'detectiveReviews', 'languageSubmissions', 'lessonPlans', 'questionReviews',
  'courses', 'supportTickets',
];

// These are the relationships explicitly used by the v1.9.0 application code.
// The audit reports counts only; it never prints referenced values or user data.
const relationshipRules = {
  users: { classIds: { target: 'classes', array: true } },
  classes: { teacherId: { target: 'users' } },
  assignments: {
    classId: { target: 'classes' }, studentId: { target: 'users' },
    testId: { target: 'teacherTests' },
  },
  attempts: {
    userId: { target: 'users' }, assignmentId: { target: 'assignments' },
    examSessionId: { target: 'examSessions' }, liveSessionId: { target: 'liveSessions' },
  },
  teacherNotes: {
    classId: { target: 'classes' }, studentId: { target: 'users' }, teacherId: { target: 'users' },
  },
  teacherTests: { classId: { target: 'classes' }, teacherId: { target: 'users' } },
  reviewSchedules: { userId: { target: 'users' } },
  telegramLinks: { userId: { target: 'users' } },
  examSessions: {
    userId: { target: 'users' }, questionIds: { target: 'questions', array: true },
  },
  liveSessions: { classId: { target: 'classes' }, teacherId: { target: 'users' } },
  chatMessages: {
    classId: { target: 'classes' }, studentId: { target: 'users' }, senderId: { target: 'users' },
  },
  questionReports: { userId: { target: 'users' }, questionId: { target: 'questions' } },
  placementAttempts: { userId: { target: 'users' } },
  detectiveReviews: { userId: { target: 'users' }, attemptId: { target: 'attempts' } },
  languageSubmissions: { userId: { target: 'users' } },
  lessonPlans: { classId: { target: 'classes' }, teacherId: { target: 'users' } },
  questionReviews: { classId: { target: 'classes' }, questionId: { target: 'questions' } },
  courses: { classId: { target: 'classes' }, teacherId: { target: 'users' } },
  supportTickets: { userId: { target: 'users' } },
};

function idString(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toHexString === 'function') return value.toHexString();
  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') return String(value);
  return String(value);
}

function valueType(value) {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (value instanceof Date) return 'date';
  if (Buffer.isBuffer(value)) return 'binary';
  if (typeof value?.toHexString === 'function') return 'objectId';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value;
}

function scanSpecialTypes(value, counts, depth = 0) {
  if (depth > 20 || value === null || value === undefined) return;
  if (value instanceof Date) { counts.date = (counts.date || 0) + 1; return; }
  if (Buffer.isBuffer(value)) { counts.binary = (counts.binary || 0) + 1; return; }
  if (typeof value?.toHexString === 'function') { counts.objectId = (counts.objectId || 0) + 1; return; }
  if (Array.isArray(value)) {
    for (const item of value) scanSpecialTypes(item, counts, depth + 1);
    return;
  }
  if (typeof value === 'object') {
    for (const child of Object.values(value)) scanSpecialTypes(child, counts, depth + 1);
  }
}

function safeCollectionName(name) {
  if (!collections.includes(name)) throw new Error(`Unexpected collection name: ${name}`);
  return name;
}

async function main() {
  const mongoUri = process.env.MONGO_URI?.trim();
  console.log('🔎 MistakeDNA v1.9.0 — detailed MongoDB structure audit (READ-ONLY)');
  console.log('Only aggregate metadata is reported. No documents, emails, passwords, message text, or connection strings are printed.');
  if (!mongoUri || !/^mongodb(\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error('MONGO_URI is missing or has an invalid MongoDB URI scheme.');
  }

  await connectMongoWithDnsFallback(mongoUri, {
    connect: uri => mongoose.connect(uri, { serverSelectionTimeoutMS: 12000 }),
    disconnect: () => mongoose.disconnect(),
  });

  const db = mongoose.connection.db;
  const idSets = {};
  const collectionSummaries = {};
  const duplicateIdStringCounts = {};
  const relationSummaries = [];

  // First pass: build primary-key sets without logging values.
  for (const name of collections) {
    safeCollectionName(name);
    const ids = new Set();
    const stringIdFrequency = new Map();
    const cursor = db.collection(name).find({}, { projection: { _id: 1 } });
    for await (const doc of cursor) {
      const id = idString(doc._id);
      if (id !== null) {
        ids.add(id);
        stringIdFrequency.set(id, (stringIdFrequency.get(id) || 0) + 1);
      }
    }
    idSets[name] = ids;
    duplicateIdStringCounts[name] = [...stringIdFrequency.values()].filter(count => count > 1).length;
  }

  // Second pass: document shape, ID quality, business-key duplicates, and references.
  const userEmails = new Map();
  const joinCodes = new Map();
  let userMissingEmail = 0;
  let userMissingPasswordHash = 0;
  const userRoleCounts = {};

  for (const name of collections) {
    const stats = {
      count: 0,
      fields: {},
      idFieldPresent: 0,
      idFieldMismatchWithMongoId: 0,
      missingMongoId: 0,
      specialBsonTypes: {},
      references: {},
    };
    const cursor = db.collection(name).find({});

    for await (const doc of cursor) {
      stats.count += 1;
      if (doc._id === undefined || doc._id === null) stats.missingMongoId += 1;
      if (Object.prototype.hasOwnProperty.call(doc, 'id')) {
        stats.idFieldPresent += 1;
        if (idString(doc.id) !== idString(doc._id)) stats.idFieldMismatchWithMongoId += 1;
      }
      scanSpecialTypes(doc, stats.specialBsonTypes);

      for (const [field, value] of Object.entries(doc)) {
        const fieldStats = stats.fields[field] ||= { present: 0, types: {} };
        fieldStats.present += 1;
        const type = valueType(value);
        fieldStats.types[type] = (fieldStats.types[type] || 0) + 1;
      }

      if (name === 'users') {
        const email = typeof doc.email === 'string' ? doc.email.trim().toLowerCase() : '';
        if (!email) userMissingEmail += 1;
        else userEmails.set(email, (userEmails.get(email) || 0) + 1);
        if (!doc.passwordHash) userMissingPasswordHash += 1;
        const role = typeof doc.role === 'string' && doc.role.trim() ? doc.role.trim() : '(missing)';
        userRoleCounts[role] = (userRoleCounts[role] || 0) + 1;
      }
      if (name === 'classes') {
        const code = typeof doc.joinCode === 'string' ? doc.joinCode.trim().toLowerCase() : '';
        if (code) joinCodes.set(code, (joinCodes.get(code) || 0) + 1);
      }

      const rules = relationshipRules[name] || {};
      for (const [field, rule] of Object.entries(rules)) {
        if (!Object.prototype.hasOwnProperty.call(doc, field)) continue;
        const raw = doc[field];
        const values = rule.array ? (Array.isArray(raw) ? raw : [raw]) : [raw];
        const summary = stats.references[field] ||= { target: rule.target, checked: 0, empty: 0, dangling: 0 };
        for (const ref of values) {
          if (ref === null || ref === undefined || ref === '') { summary.empty += 1; continue; }
          summary.checked += 1;
          if (!idSets[rule.target]?.has(idString(ref))) summary.dangling += 1;
        }
      }
    }
    collectionSummaries[name] = stats;
  }

  for (const [sourceCollection, stats] of Object.entries(collectionSummaries)) {
    for (const [field, ref] of Object.entries(stats.references)) {
      relationSummaries.push({ sourceCollection, field, targetCollection: ref.target, checked: ref.checked, empty: ref.empty, dangling: ref.dangling });
    }
  }

  const duplicateEmailGroups = [...userEmails.values()].filter(count => count > 1).length;
  const duplicateJoinCodeGroups = [...joinCodes.values()].filter(count => count > 1).length;
  const totalDocuments = Object.values(collectionSummaries).reduce((sum, entry) => sum + entry.count, 0);
  const report = {
    reportType: 'MistakeDNA v1.9.0 read-only source structure audit',
    generatedAt: new Date().toISOString(),
    sourceDatabase: mongoose.connection.name || '(unknown)',
    privacy: 'No raw document values, credentials, emails, password hashes, message text, or personal data are included.',
    totals: { collectionsAudited: collections.length, documents: totalDocuments },
    userIntegrity: {
      roleCounts: userRoleCounts,
      missingEmail: userMissingEmail,
      missingPasswordHash: userMissingPasswordHash,
      duplicateNormalizedEmailGroups: duplicateEmailGroups,
    },
    classIntegrity: { duplicateJoinCodeGroups },
    duplicateStringifiedMongoIdsByCollection: duplicateIdStringCounts,
    relationships: relationSummaries,
    collections: collectionSummaries,
    limitations: [
      'This is a structural audit, not a data export or migration.',
      'Relationship checks cover only explicit v1.9.0 reference fields listed in this script.',
      'A clean relationship count does not replace a row-by-row checksum verification after migration.',
    ],
  };

  const outDir = path.join(os.homedir(), 'Documents', 'MistakeDNA-Audit');
  await fs.mkdir(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(outDir, `migration-audit-${stamp}.json`);
  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), { encoding: 'utf8', flag: 'wx' });

  console.log(`\nSource database: ${report.sourceDatabase}`);
  console.log('\nCollection                 Documents  Fields  Special BSON');
  console.log('----------------------------------------------------------');
  for (const name of collections) {
    const item = collectionSummaries[name];
    const fieldCount = Object.keys(item.fields).length;
    const specialCount = Object.values(item.specialBsonTypes).reduce((sum, count) => sum + count, 0);
    console.log(`${name.padEnd(26)} ${String(item.count).padStart(9)} ${String(fieldCount).padStart(7)} ${String(specialCount).padStart(13)}`);
  }
  console.log('----------------------------------------------------------');
  console.log(`TOTAL${''.padEnd(21)} ${String(totalDocuments).padStart(9)}`);
  console.log(`Users missing email: ${userMissingEmail}`);
  console.log(`Users missing password hash: ${userMissingPasswordHash}`);
  console.log(`Duplicate normalized email groups: ${duplicateEmailGroups}`);
  console.log(`Duplicate class join-code groups: ${duplicateJoinCodeGroups}`);
  console.log(`Relationship checks: ${relationSummaries.length}; dangling references: ${relationSummaries.reduce((sum, item) => sum + item.dangling, 0)}`);
  console.log('\nField names and BSON type summaries are saved locally; no field values were exported.');
  console.log(`Audit report: ${reportPath}`);
  console.log('✅ Read-only audit complete. No MongoDB or PostgreSQL rows were modified.');
}

try {
  await main();
} catch (error) {
  const safeMessage = String(error?.code || error?.message || 'unknown error')
    .replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[redacted]')
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[redacted]');
  console.error('\n❌ Migration audit failed. No source or target records were modified.');
  console.error('ℹ️', safeMessage);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
}
