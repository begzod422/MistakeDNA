-- MistakeDNA v1.9.0 -> PostgreSQL migration preparation.
-- NOT executed automatically. Review and run only against a NEW staging database.
-- Legacy documents are preserved in JSONB during the compatibility migration.

BEGIN;

CREATE TABLE IF NOT EXISTS mdna_schema_migrations (
  version       TEXT PRIMARY KEY,
  description   TEXT NOT NULL,
  applied_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mdna_migration_runs (
  id                TEXT PRIMARY KEY,
  status            TEXT NOT NULL CHECK (status IN ('planned', 'running', 'verified', 'failed')),
  source_name       TEXT NOT NULL,
  target_name       TEXT NOT NULL,
  started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at       TIMESTAMPTZ,
  collection_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  checksum_summary  JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes             JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- The 20 existing collection names from backend/src/storage.js in v1.9.0.
-- IDs are TEXT: several collections use generated UUIDs, but question IDs and
-- Telegram-mirrored ticket IDs are not guaranteed to be UUIDs.
CREATE TABLE IF NOT EXISTS mdna_users (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_questions (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_attempts (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_classes (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_assignments (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_teacher_notes (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_teacher_tests (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_review_schedules (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_telegram_links (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_exam_sessions (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_live_sessions (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_chat_messages (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_question_reports (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_placement_attempts (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_detective_reviews (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_language_submissions (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_lesson_plans (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_question_reviews (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_courses (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS mdna_support_tickets (
  id TEXT PRIMARY KEY,
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);

-- Indexes for fields used by v1.9.0 API filters. Dates remain ISO-8601 text
-- in the JSONB payload during compatibility mode. Indexes are non-unique until
-- a read-only duplicate preflight confirms uniqueness in the source data.
CREATE INDEX IF NOT EXISTS mdna_users_email_idx
  ON mdna_users ((LOWER(payload->>'email')));
CREATE INDEX IF NOT EXISTS mdna_users_role_idx
  ON mdna_users ((payload->>'role'));
CREATE INDEX IF NOT EXISTS mdna_users_class_ids_gin_idx
  ON mdna_users USING GIN ((payload->'classIds'));

CREATE INDEX IF NOT EXISTS mdna_questions_topic_idx
  ON mdna_questions ((payload->>'topic'));

CREATE INDEX IF NOT EXISTS mdna_attempts_user_created_idx
  ON mdna_attempts ((payload->>'userId'), (payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_attempts_assignment_idx
  ON mdna_attempts ((payload->>'assignmentId'));
CREATE INDEX IF NOT EXISTS mdna_attempts_exam_session_idx
  ON mdna_attempts ((payload->>'examSessionId'));
CREATE INDEX IF NOT EXISTS mdna_attempts_live_session_idx
  ON mdna_attempts ((payload->>'liveSessionId'));

CREATE INDEX IF NOT EXISTS mdna_classes_teacher_idx
  ON mdna_classes ((payload->>'teacherId'));
CREATE INDEX IF NOT EXISTS mdna_classes_join_code_idx
  ON mdna_classes ((payload->>'joinCode'));

CREATE INDEX IF NOT EXISTS mdna_assignments_class_due_idx
  ON mdna_assignments ((payload->>'classId'), (payload->>'dueAt'));
CREATE INDEX IF NOT EXISTS mdna_assignments_student_idx
  ON mdna_assignments ((payload->>'studentId'));

CREATE INDEX IF NOT EXISTS mdna_teacher_notes_class_student_idx
  ON mdna_teacher_notes ((payload->>'classId'), (payload->>'studentId'));
CREATE INDEX IF NOT EXISTS mdna_teacher_tests_class_teacher_idx
  ON mdna_teacher_tests ((payload->>'classId'), (payload->>'teacherId'));
CREATE INDEX IF NOT EXISTS mdna_review_schedules_user_topic_idx
  ON mdna_review_schedules ((payload->>'userId'), (payload->>'topic'));
CREATE INDEX IF NOT EXISTS mdna_telegram_links_user_expires_idx
  ON mdna_telegram_links ((payload->>'userId'), (payload->>'expiresAt'));
CREATE INDEX IF NOT EXISTS mdna_telegram_links_code_hash_idx
  ON mdna_telegram_links ((payload->>'codeHash'));
CREATE INDEX IF NOT EXISTS mdna_exam_sessions_user_status_idx
  ON mdna_exam_sessions ((payload->>'userId'), (payload->>'status'), (payload->>'expiresAt'));
CREATE INDEX IF NOT EXISTS mdna_live_sessions_class_status_idx
  ON mdna_live_sessions ((payload->>'classId'), (payload->>'status'), (payload->>'expiresAt'));
CREATE INDEX IF NOT EXISTS mdna_chat_messages_conversation_idx
  ON mdna_chat_messages ((payload->>'classId'), (payload->>'studentId'), (payload->>'createdAt'));
CREATE INDEX IF NOT EXISTS mdna_question_reports_user_created_idx
  ON mdna_question_reports ((payload->>'userId'), (payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_placement_attempts_user_created_idx
  ON mdna_placement_attempts ((payload->>'userId'), (payload->>'createdAt') DESC);

-- v1.9 features: Error Passport / Detective / language practice / lesson plans /
-- question quality / course builder / website & Telegram support center.
CREATE INDEX IF NOT EXISTS mdna_detective_reviews_user_attempt_idx
  ON mdna_detective_reviews ((payload->>'userId'), (payload->>'attemptId'));
CREATE INDEX IF NOT EXISTS mdna_language_submissions_user_created_idx
  ON mdna_language_submissions ((payload->>'userId'), (payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_lesson_plans_class_created_idx
  ON mdna_lesson_plans ((payload->>'classId'), (payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_question_reviews_class_question_idx
  ON mdna_question_reviews ((payload->>'classId'), (payload->>'questionId'));
CREATE INDEX IF NOT EXISTS mdna_courses_class_visibility_idx
  ON mdna_courses ((payload->>'classId'), (payload->>'published'), (payload->>'archived'));
CREATE INDEX IF NOT EXISTS mdna_support_tickets_user_created_idx
  ON mdna_support_tickets ((payload->>'userId'), (payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_support_tickets_source_status_idx
  ON mdna_support_tickets ((payload->>'source'), (payload->>'status'));
CREATE INDEX IF NOT EXISTS mdna_support_tickets_telegram_chat_idx
  ON mdna_support_tickets ((payload->>'telegramChatId'));

COMMIT;
