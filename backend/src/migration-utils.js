import { createHash } from 'node:crypto';

export const LEGACY_COLLECTIONS = Object.freeze([
  'users', 'questions', 'attempts', 'classes', 'assignments', 'teacherNotes',
  'teacherTests', 'reviewSchedules', 'telegramLinks', 'examSessions',
  'liveSessions', 'chatMessages', 'questionReports', 'placementAttempts',
  'detectiveReviews', 'languageSubmissions', 'lessonPlans', 'questionReviews',
  'courses', 'supportTickets',
]);

export const META_TABLES = Object.freeze([
  'mdna_schema_migrations',
  'mdna_migration_runs',
]);

export const RELATIONSHIP_RULES = Object.freeze({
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
});

export function tableForCollection(name) {
  if (!LEGACY_COLLECTIONS.includes(name)) throw new Error(`Unknown legacy collection: ${name}`);
  return `mdna_${name.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)}`;
}

function normalizeForJson(value, depth = 0) {
  if (depth > 40) throw new TypeError('Document nesting exceeds the migration safety limit');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Non-finite number cannot be represented safely in JSONB');
    return value;
  }
  if (typeof value === 'bigint' || typeof value === 'function' || typeof value === 'symbol' || value === undefined) {
    throw new TypeError(`Unsupported JSONB value type: ${typeof value}`);
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new TypeError('Invalid Date cannot be represented safely in JSONB');
    return value.toISOString();
  }
  if (Buffer.isBuffer(value)) return { $binaryBase64: value.toString('base64') };
  if (typeof value?.toHexString === 'function') return value.toHexString();
  if (Array.isArray(value)) return value.map(item => normalizeForJson(item, depth + 1));
  if (typeof value === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new TypeError(`Unsupported BSON/object type: ${value.constructor?.name || 'unknown'}`);
    }
    const normalized = {};
    for (const key of Object.keys(value).sort()) {
      const child = value[key];
      if (child === undefined) continue;
      normalized[key] = normalizeForJson(child, depth + 1);
    }
    return normalized;
  }
  throw new TypeError('Unsupported document value');
}

export function stableStringify(value) {
  return JSON.stringify(normalizeForJson(value));
}

export function mapLegacyDocument(document) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    throw new TypeError('Legacy MongoDB document must be an object');
  }
  const rawId = document._id ?? document.id;
  if (rawId === null || rawId === undefined || String(rawId).length === 0) {
    throw new TypeError('Legacy MongoDB document has no usable _id');
  }
  if (typeof rawId !== 'string') {
    throw new TypeError('Legacy MongoDB _id is not a string; explicit type-preserving mapping is required');
  }
  if (document._id !== undefined && document.id !== undefined && document.id !== document._id) {
    throw new TypeError('Legacy document id and _id fields disagree');
  }
  const payload = { ...document };
  delete payload._id;
  delete payload.id;
  // Validate the exact JSONB-compatible payload that the compatibility storage layer uses.
  stableStringify(payload);
  return { id: rawId, payload };
}

export function digestRows(rows) {
  const hash = createHash('sha256');
  const sorted = [...rows].sort((a, b) => a.id.localeCompare(b.id));
  for (const row of sorted) {
    hash.update(stableStringify({ id: row.id, payload: row.payload }));
    hash.update('\n');
  }
  return hash.digest('hex');
}

export function inspectRelationships(collectionDocuments) {
  const idSets = new Map();
  for (const name of LEGACY_COLLECTIONS) {
    const docs = collectionDocuments.get(name) || [];
    idSets.set(name, new Set(docs.map(doc => mapLegacyDocument(doc).id)));
  }

  const summaries = [];
  for (const [sourceName, rules] of Object.entries(RELATIONSHIP_RULES)) {
    const docs = collectionDocuments.get(sourceName) || [];
    for (const [field, rule] of Object.entries(rules)) {
      const summary = { sourceCollection: sourceName, field, targetCollection: rule.target, checked: 0, empty: 0, dangling: 0 };
      const targetIds = idSets.get(rule.target) || new Set();
      for (const doc of docs) {
        const raw = doc[field];
        const values = rule.array ? (Array.isArray(raw) ? raw : raw == null ? [] : [raw]) : [raw];
        for (const value of values) {
          if (value === null || value === undefined || value === '') { summary.empty += 1; continue; }
          summary.checked += 1;
          if (!targetIds.has(String(value))) summary.dangling += 1;
        }
      }
      summaries.push(summary);
    }
  }
  return summaries;
}

export function duplicateGroupCount(values) {
  const counts = new Map();
  for (const raw of values) {
    const value = String(raw ?? '').trim().toLowerCase();
    if (value) counts.set(value, (counts.get(value) || 0) + 1);
  }
  return [...counts.values()].filter(count => count > 1).length;
}
