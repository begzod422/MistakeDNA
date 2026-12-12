import 'dotenv/config';
import mongoose from 'mongoose';
import pg from 'pg';
const {Pool}=pg;
import {connectMongoWithDnsFallback} from '../src/mongo-dns.js';
import {normalizePostgresConnectionString} from '../src/postgres-connection.js';

const collections=['users','questions','attempts','classes','assignments','teacherNotes','teacherTests','reviewSchedules','telegramLinks','examSessions','liveSessions','chatMessages','questionReports','placementAttempts','detectiveReviews','languageSubmissions','lessonPlans','questionReviews','courses','supportTickets'];
const snake=value=>value.replace(/[A-Z]/g,char=>`_${char.toLowerCase()}`);
const tableFor=name=>`mdna_${snake(name)}`;
const mongoUri=process.env.MONGO_URI?.trim();
const postgresUrl=process.env.DATABASE_URL?.trim();
console.log('🔎 MistakeDNA — READ-ONLY MongoDB → PostgreSQL preflight');
console.log('This script only reads counts. It does not insert, update, delete, or copy data.');
if(!mongoUri||!postgresUrl){
  console.error('❌ MONGO_URI and DATABASE_URL must both be configured in the execution environment.');
  process.exitCode=1;
}else{
  const pool=new Pool({connectionString:normalizePostgresConnectionString(postgresUrl),max:2,connectionTimeoutMillis:7000,idleTimeoutMillis:1000});
  try{
    await connectMongoWithDnsFallback(mongoUri,{connect:uri=>mongoose.connect(uri,{serverSelectionTimeoutMS:7000}),disconnect:()=>mongoose.disconnect()});
    await pool.query('SELECT 1');
    const rows=[];let hasMissing=false;
    for(const name of collections){
      const source=await mongoose.connection.db.collection(name).countDocuments({});
      const table=tableFor(name);
      const exists=await pool.query('SELECT to_regclass($1) IS NOT NULL AS exists',[`public.${table}`]);
      if(!exists.rows[0].exists){rows.push({name,source,target:'missing'});hasMissing=true;continue;}
      const target=await pool.query(`SELECT COUNT(*)::bigint AS count FROM ${table}`);
      rows.push({name,source,target:Number(target.rows[0].count)});
    }
    console.log('\nCollection                 MongoDB      PostgreSQL');
    console.log('--------------------------------------------------');
    for(const row of rows)console.log(`${row.name.padEnd(27)} ${String(row.source).padStart(8)}      ${String(row.target).padStart(10)}`);
    const totals=rows.reduce((acc,row)=>({source:acc.source+row.source,target:acc.target+(typeof row.target==='number'?row.target:0)}),{source:0,target:0});
    console.log('--------------------------------------------------');
    console.log(`TOTAL                       ${String(totals.source).padStart(8)}      ${hasMissing?'schema incomplete':String(totals.target).padStart(10)}`);
    if(hasMissing)process.exitCode=2;
    else if(rows.some(row=>row.source!==row.target)){console.warn('\n⚠️ Counts differ. Do not switch the application yet.');process.exitCode=2;}
    else console.log('\n✅ Counts match. This is only a count preflight, not proof of row-by-row equivalence.');
  }catch(error){
    console.error('\n❌ Preflight failed. No source or target records were modified.');
    console.error('ℹ️',String(error.code||error.message||'unknown error').replace(/postgres(?:ql)?:\/\/[^\s]+/gi,'[redacted]'));
    process.exitCode=1;
  }finally{
    await pool.end().catch(()=>{});
    await mongoose.disconnect().catch(()=>{});
  }
}
