-- MistakeDNA v1.9.1 additive billing/admin collections.
-- Run ONLY after reviewing and backing up the target database.
-- This migration creates new tables only; it does not update or delete legacy rows.
BEGIN;
CREATE TABLE IF NOT EXISTS mdna_plans (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_subscriptions (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_payments (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_payment_receipts (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_notifications (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_moderation_logs (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_admin_audit_logs (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE TABLE IF NOT EXISTS mdna_billing_usage (id TEXT PRIMARY KEY, payload JSONB NOT NULL CHECK (jsonb_typeof(payload)='object'));
CREATE INDEX IF NOT EXISTS mdna_subscriptions_user_status_idx ON mdna_subscriptions ((payload->>'userId'),(payload->>'status'),(payload->>'endsAt'));
CREATE INDEX IF NOT EXISTS mdna_payments_user_created_idx ON mdna_payments ((payload->>'userId'),(payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_payments_status_created_idx ON mdna_payments ((payload->>'status'),(payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_payment_receipts_sha_idx ON mdna_payment_receipts ((payload->>'sha256'));
CREATE INDEX IF NOT EXISTS mdna_notifications_user_created_idx ON mdna_notifications ((payload->>'userId'),(payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_moderation_logs_user_created_idx ON mdna_moderation_logs ((payload->>'userId'),(payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_admin_audit_logs_created_idx ON mdna_admin_audit_logs ((payload->>'createdAt') DESC);
CREATE INDEX IF NOT EXISTS mdna_billing_usage_user_type_created_idx ON mdna_billing_usage ((payload->>'userId'),(payload->>'type'),(payload->>'createdAt') DESC);
INSERT INTO mdna_schema_migrations(version,description) VALUES ('002_billing_admin_additive','Add billing, subscription, receipt, notification and admin audit collections') ON CONFLICT (version) DO NOTHING;
COMMIT;
