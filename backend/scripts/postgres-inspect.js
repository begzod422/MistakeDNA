import 'dotenv/config';
import pg from 'pg';
import {normalizePostgresConnectionString} from '../src/postgres-connection.js';

const url=process.env.DATABASE_URL?.trim();
console.log('🔎 MistakeDNA — PostgreSQL inventory (READ-ONLY; no rows are changed)');
if(!url){
  console.error('❌ DATABASE_URL is not configured.');
  process.exitCode=1;
}else{
  const Pool=pg.Pool||pg.default?.Pool;
  if(!Pool)throw new Error('The pg package does not expose Pool');
  const pool=new Pool({connectionString:normalizePostgresConnectionString(url),max:1,connectionTimeoutMillis:7000,idleTimeoutMillis:1000});
  try{
    const meta=await pool.query("SELECT current_database() AS database_name, current_schema() AS schema_name");
    console.log(`Connected to database: ${meta.rows[0].database_name}; schema: ${meta.rows[0].schema_name}`);
    const result=await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema() AND table_type='BASE TABLE' ORDER BY table_name");
    if(!result.rows.length)console.log('No user tables found in the current schema.');
    for(const row of result.rows){
      const table=row.table_name;
      if(!/^[a-z_][a-z0-9_]*$/i.test(table)){console.log(`${table}: skipped (unexpected identifier)`);continue;}
      const count=await pool.query(`SELECT COUNT(*)::bigint AS count FROM "${table}"`);
      console.log(`${table}: ${count.rows[0].count} rows`);
    }
    console.log('✅ Inventory complete. No inserts, updates, or deletes were performed.');
  }catch(error){
    console.error('❌ PostgreSQL inspection failed.');
    console.error('ℹ️',String(error.code||error.message||'unknown error').replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[redacted]'));
    process.exitCode=1;
  }finally{await pool.end().catch(()=>{});}
}
