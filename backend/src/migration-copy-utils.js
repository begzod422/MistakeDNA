import {
  LEGACY_COLLECTIONS,
  mapLegacyDocument,
  digestRows,
  inspectRelationships,
  duplicateGroupCount,
} from './migration-utils.js';

// Counts approved in the user's completed v1.9.0 read-only preflight.
// Any source change requires a fresh backup, audit, and dry-run before copying.
export const APPROVED_SOURCE_COUNTS = Object.freeze({
  users: 6,
  questions: 90,
  attempts: 5,
  classes: 1,
  assignments: 0,
  teacherNotes: 0,
  teacherTests: 0,
  reviewSchedules: 0,
  telegramLinks: 0,
  examSessions: 0,
  liveSessions: 0,
  chatMessages: 0,
  questionReports: 0,
  placementAttempts: 0,
  detectiveReviews: 0,
  languageSubmissions: 0,
  lessonPlans: 0,
  questionReviews: 0,
  courses: 0,
  supportTickets: 0,
});

export const APPROVED_ROLE_COUNTS = Object.freeze({ student: 5, teacher: 1 });

export function mapAndValidateSource(collectionDocuments) {
  const mapped = new Map();
  const sourceDigests = {};
  const counts = {};
  let invalidDocuments = 0;

  for (const name of LEGACY_COLLECTIONS) {
    const docs = collectionDocuments.get(name) || [];
    const seen = new Set();
    const rows = [];
    for (const doc of docs) {
      const row = mapLegacyDocument(doc);
      if (seen.has(row.id)) throw new Error(`Duplicate source ID in collection ${name}`);
      seen.add(row.id);
      rows.push(row);
    }
    mapped.set(name, rows);
    counts[name] = docs.length;
    sourceDigests[name] = digestRows(rows);
  }

  const unexpectedCounts = [];
  for (const name of LEGACY_COLLECTIONS) {
    if (counts[name] !== APPROVED_SOURCE_COUNTS[name]) {
      unexpectedCounts.push(`${name}: expected ${APPROVED_SOURCE_COUNTS[name]}, found ${counts[name]}`);
    }
  }
  if (unexpectedCounts.length) {
    throw new Error(`Source changed since approved dry-run; run backup, audit, and dry-run again. ${unexpectedCounts.join('; ')}`);
  }

  const users = collectionDocuments.get('users') || [];
  const classes = collectionDocuments.get('classes') || [];
  const usersMissingEmail = users.filter(user => typeof user.email !== 'string' || !user.email.trim()).length;
  const usersMissingPasswordHash = users.filter(user => typeof user.passwordHash !== 'string' || !user.passwordHash.trim()).length;
  if (usersMissingEmail || usersMissingPasswordHash) {
    throw new Error(`User integrity check failed (missingEmail=${usersMissingEmail}, missingPasswordHash=${usersMissingPasswordHash}); no data was copied.`);
  }
  const roleCounts = {};
  for (const user of users) {
    const role = typeof user.role === 'string' && user.role.trim() ? user.role.trim() : '(missing)';
    roleCounts[role] = (roleCounts[role] || 0) + 1;
  }
  const normalizedRoles = Object.fromEntries(Object.entries(roleCounts).sort(([a], [b]) => a.localeCompare(b)));
  const approvedRoles = Object.fromEntries(Object.entries(APPROVED_ROLE_COUNTS).sort(([a], [b]) => a.localeCompare(b)));
  if (JSON.stringify(normalizedRoles) !== JSON.stringify(approvedRoles)) {
    throw new Error('Source role counts changed since audit; no data was copied. Re-audit before continuing.');
  }

  if (duplicateGroupCount(users.map(user => user.email)) !== 0) {
    throw new Error('Duplicate normalized email groups found; no data was copied.');
  }
  if (duplicateGroupCount(classes.map(item => item.joinCode)) !== 0) {
    throw new Error('Duplicate class join-code groups found; no data was copied.');
  }

  const relationships = inspectRelationships(collectionDocuments);
  const danglingReferences = relationships.reduce((sum, item) => sum + item.dangling, 0);
  if (danglingReferences !== 0) throw new Error(`Source has ${danglingReferences} dangling references; no data was copied.`);

  const totalDocuments = Object.values(counts).reduce((sum, count) => sum + count, 0);
  if (totalDocuments !== 102) throw new Error(`Expected 102 approved source documents; found ${totalDocuments}.`);

  return { mapped, counts, sourceDigests, relationships, roleCounts: normalizedRoles, totalDocuments, invalidDocuments };
}

export function assertEmptyTarget(targetCounts) {
  const nonEmpty = Object.entries(targetCounts).filter(([, count]) => count !== 0);
  if (nonEmpty.length) {
    throw new Error(`Target is not empty; refusing to overwrite existing data (${nonEmpty.map(([name, count]) => `${name}=${count}`).join(', ')}).`);
  }
}

export function verifyTargetAgainstSource(sourceRowsByCollection, targetRowsByCollection) {
  const results = [];
  for (const name of LEGACY_COLLECTIONS) {
    const sourceRows = sourceRowsByCollection.get(name) || [];
    const targetRows = targetRowsByCollection.get(name) || [];
    const sourceDigest = digestRows(sourceRows);
    const targetDigest = digestRows(targetRows);
    if (sourceRows.length !== targetRows.length || sourceDigest !== targetDigest) {
      throw new Error(`Post-copy verification failed for collection ${name}. Transaction must be rolled back.`);
    }
    results.push({ collection: name, count: sourceRows.length, digestSha256: sourceDigest, verified: true });
  }
  return results;
}

export function assertTargetRelationships(targetDocumentsByCollection) {
  const relationships = inspectRelationships(targetDocumentsByCollection);
  const dangling = relationships.reduce((sum, item) => sum + item.dangling, 0);
  if (dangling !== 0) throw new Error(`PostgreSQL copy has ${dangling} dangling references. Transaction must be rolled back.`);
  return relationships;
}


export function assertApprovedDryRunReport(report, source) {
  if (!report || report.reportType !== 'MistakeDNA v1.9.0 MongoDB to PostgreSQL migration dry-run') {
    throw new Error('A matching successful v1.9.0 dry-run report was not found. Run migration:dry-run again.');
  }
  if (report.mode !== 'READ_ONLY_DRY_RUN' || report.decision !== 'DRY_RUN_READY_FOR_SEPARATE_COPY_APPROVAL') {
    throw new Error('The latest dry-run report is not approved for copy; rerun a clean dry-run before copying.');
  }
  if (report.sourceDatabase !== 'test' || report.targetDatabase !== 'mistakedna_postgres' || report.targetSchema !== 'public') {
    throw new Error('The dry-run report database identity does not match the approved source and target.');
  }
  if (Array.isArray(report.blockers) && report.blockers.length) {
    throw new Error('The dry-run report contains blockers; no data was copied.');
  }
  if (report.totals?.sourceDocuments !== 102 || report.totals?.targetRows !== 0) {
    throw new Error('The dry-run report does not match the approved 102-document empty-target baseline.');
  }
  const reportCollections = new Map((report.collections || []).map(item => [item.collection, item]));
  for (const name of LEGACY_COLLECTIONS) {
    const item = reportCollections.get(name);
    if (!item || item.targetRows !== 0 || item.targetEmpty !== true || item.invalidDocuments !== 0 || item.idCollisions !== 0) {
      throw new Error(`Dry-run precondition failed for collection ${name}.`);
    }
    if (item.sourceDocuments !== source.counts[name] || item.sourceMappableRows !== source.counts[name]) {
      throw new Error(`Source counts differ from the approved dry-run for collection ${name}.`);
    }
    if (item.sourceDigestSha256 !== source.sourceDigests[name]) {
      throw new Error(`Source contents changed since the approved dry-run in collection ${name}; rerun audit and dry-run.`);
    }
  }
  return true;
}
