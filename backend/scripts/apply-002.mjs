import fs from 'node:fs';
import pg from 'pg';
import { normalizePostgresConnectionString } from '../src/postgres-connection.js';
const client = new pg.Client({ connectionString: normalizePostgresConnectionString(process.env.DATABASE_URL) });
await client.connect();
await client.query(fs.readFileSync(new URL('../migrations/postgres/002_billing_admin_additive.sql', import.meta.url), 'utf8'));
const r = await client.query("select count(*)::int as n from information_schema.tables where table_schema='public'");
console.log('Tables in public:', r.rows[0].n);
await client.end();
