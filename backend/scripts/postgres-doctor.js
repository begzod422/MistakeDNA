import 'dotenv/config';
import {normalizePostgresConnectionString} from '../src/postgres-connection.js';

const url=process.env.DATABASE_URL?.trim();
console.log('🩺 MistakeDNA — PostgreSQL diagnostics (credentials are never printed)');
if(!url){
  console.error('❌ DATABASE_URL is not configured. Add it to the backend service environment, not to source files.');
  process.exitCode=1;
}else{
  const pg=await import('pg');
  const Pool=pg.Pool||pg.default?.Pool;
  if(!Pool)throw new Error('The pg package does not expose Pool');
  const pool=new Pool({connectionString:normalizePostgresConnectionString(url),max:1,connectionTimeoutMillis:7000,idleTimeoutMillis:1000});
  try{
    const result=await pool.query('SELECT current_database() AS database_name, current_setting(\'server_version\') AS server_version');
    console.log(`✅ PostgreSQL connection successful (${result.rows[0].server_version})`);
    const tables=['mdna_users','mdna_questions','mdna_attempts','mdna_classes','mdna_assignments','mdna_teacher_notes','mdna_teacher_tests','mdna_review_schedules','mdna_telegram_links','mdna_exam_sessions','mdna_live_sessions','mdna_chat_messages','mdna_question_reports','mdna_placement_attempts','mdna_detective_reviews','mdna_language_submissions','mdna_lesson_plans','mdna_question_reviews','mdna_courses','mdna_support_tickets'];
    const found=await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema() AND table_name=ANY($1::text[])",[tables]);
    const have=new Set(found.rows.map(x=>x.table_name));
    const missing=tables.filter(x=>!have.has(x));
    if(missing.length){console.warn(`⚠️ PostgreSQL is reachable, but the v1.9 schema is incomplete: ${missing.length}/20 tables missing.`);console.warn('Apply the reviewed staging schema before enabling PostgreSQL storage.');process.exitCode=2;}
    else console.log('✅ v1.9 compatibility schema found (20/20 tables)');
  }catch(error){
    console.error('❌ PostgreSQL connection failed. Check the Render Internal Database URL and credential status.');
    console.error('ℹ️',String(error.code||error.message||'unknown error').replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[redacted]'));
    process.exitCode=1;
  }finally{await pool.end().catch(()=>{});}
}
