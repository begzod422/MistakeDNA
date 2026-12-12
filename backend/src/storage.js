import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import {connectMongoWithDnsFallback} from './mongo-dns.js';
import {normalizePostgresConnectionString} from './postgres-connection.js';

const legacyNames=['users','questions','attempts','classes','assignments','teacherNotes','teacherTests','reviewSchedules','telegramLinks','examSessions','liveSessions','chatMessages','questionReports','placementAttempts','detectiveReviews','languageSubmissions','lessonPlans','questionReviews','courses','supportTickets'];
const names=[...legacyNames,'plans','subscriptions','payments','paymentReceipts','notifications','moderationLogs','adminAuditLogs','billingUsage'];
const file=path.resolve(process.cwd(),'.data','dev.json');
const requestedDriver=String(process.env.STORAGE_DRIVER||'').trim().toLowerCase();
if(requestedDriver && !['postgres','mongodb','mongo','local'].includes(requestedDriver)){
  throw new Error('STORAGE_DRIVER must be postgres, mongodb, or local');
}
export const postgresMode=requestedDriver==='postgres';
export const mongoMode=!postgresMode && requestedDriver!=='local' && !!process.env.MONGO_URI?.trim();
export const storageMode=postgresMode?'postgresql':mongoMode?'mongodb':'local';

let state={};let models={};let pgPool=null;let postgresReady=false;
let writeQueue=Promise.resolve();
const snakeCase=value=>value.replace(/[A-Z]/g,letter=>`_${letter.toLowerCase()}`);
const pgTables=Object.freeze(Object.fromEntries(names.map(name=>[name,`mdna_${snakeCase(name)}`])));

async function save(){
  const json=JSON.stringify(state,null,2);
  writeQueue=writeQueue.catch(()=>{}).then(async()=>{
    await fs.mkdir(path.dirname(file),{recursive:true});
    const tmp=file+'.tmp';await fs.writeFile(tmp,json,'utf8');await fs.rename(tmp,file);
  });
  await writeQueue;
}
function getPgPool(){
  if(!pgPool||!postgresReady)throw new Error('PostgreSQL storage is not initialized');
  return pgPool;
}
function pgWrap(row){return row?{...(row.payload||{}),id:row.id}:null;}
function cleanPayload(doc){
  if(!doc||typeof doc!=='object'||Array.isArray(doc))throw new TypeError('Storage document must be an object');
  const payload={...doc};delete payload.id;delete payload._id;
  return payload;
}
export async function initializeStore(){
  if(postgresMode){
    const rawConnectionString=process.env.DATABASE_URL?.trim();
    if(!rawConnectionString)throw new Error('STORAGE_DRIVER=postgres requires DATABASE_URL');
    const connectionString=normalizePostgresConnectionString(rawConnectionString);
    const {Pool}=await import('pg');
    pgPool=new Pool({connectionString,max:5,connectionTimeoutMillis:7000,idleTimeoutMillis:30000,keepAlive:true});
    pgPool.on('error',error=>console.error('PostgreSQL idle client error:',error.message));
    try{
      await pgPool.query('SELECT 1');
      const expected=Object.values(pgTables);
      const result=await pgPool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = ANY($1::text[])",[expected]);
      const present=new Set(result.rows.map(row=>row.table_name));
      const missing=expected.filter(table=>!present.has(table));
      if(missing.length)throw new Error(`PostgreSQL schema is incomplete (${missing.length} tables missing). Apply the reviewed v1.9 compatibility schema to a staging database first.`);
      postgresReady=true;
      console.log('✅ PostgreSQL connected; v1.9 compatibility schema found');
    }catch(error){
      postgresReady=false;
      await pgPool.end().catch(()=>{});pgPool=null;
      throw error;
    }
    return;
  }
  if(mongoMode){
    await connectMongoWithDnsFallback(process.env.MONGO_URI,{
      connect:uri=>mongoose.connect(uri,{serverSelectionTimeoutMS:7000}),
      disconnect:()=>mongoose.disconnect(),
    });
    for(const name of names){
      const schema=new mongoose.Schema({_id:{type:String,required:true}},{strict:false,versionKey:false,collection:name});
      models[name]=mongoose.models['MistakeDNA_'+name]||mongoose.model('MistakeDNA_'+name,schema);
    }
    console.log('✅ MongoDB connected');
  }else{
    try{state=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;state={};}
    for(const name of names)state[name]??=[];
    console.log('✅ Local development storage (backend/.data/dev.json)');
  }
}
export function getStorageHealth(){
  if(postgresMode)return {mode:'postgresql',readyState:postgresReady};
  if(mongoMode)return {mode:'mongodb',readyState:mongoose.connection.readyState};
  return {mode:'local',readyState:0};
}
export async function closeStore(){
  postgresReady=false;
  if(pgPool){const pool=pgPool;pgPool=null;await pool.end();}
  if(mongoMode&&mongoose.connection.readyState!==0)await mongoose.disconnect();
}
async function refreshLocal(){
 if(mongoMode||postgresMode)return;
 try{const fresh=JSON.parse(await fs.readFile(file,'utf8'));if(fresh&&typeof fresh==='object'){state=fresh;for(const name of names)state[name]??=[];}}
 catch(e){if(e.code!=='ENOENT')throw e;}
}
const wrap=x=>x?{...x,id:x.id||x._id}:null;
export const store={
  async all(name){
    if(!names.includes(name))throw Error('Invalid collection');
    if(postgresMode){const result=await getPgPool().query(`SELECT id,payload FROM ${pgTables[name]}`);return result.rows.map(pgWrap);}
    if(mongoMode)return (await models[name].find().lean()).map(wrap);
    await refreshLocal();return state[name].map(x=>({...x}));
  },
  async byId(name,id){
    if(!names.includes(name))throw Error('Invalid collection');
    if(postgresMode){const result=await getPgPool().query(`SELECT id,payload FROM ${pgTables[name]} WHERE id=$1`,[String(id)]);return pgWrap(result.rows[0]);}
    if(mongoMode)return wrap(await models[name].findById(id).lean());
    await refreshLocal();return wrap(state[name].find(x=>x.id===id));
  },
  async insert(name,doc){
    if(!names.includes(name))throw Error('Invalid collection');
    if(postgresMode){
      const id=String(doc?.id??doc?._id??'');if(!id)throw new Error('PostgreSQL storage insert requires a non-empty id');
      const payload=cleanPayload(doc);
      const result=await getPgPool().query(`INSERT INTO ${pgTables[name]} (id,payload) VALUES ($1,$2::jsonb) RETURNING id,payload`,[id,JSON.stringify(payload)]);
      return pgWrap(result.rows[0]);
    }
    if(mongoMode){const {id,...rest}=doc;await models[name].create({_id:id,...rest});return doc;}
    await refreshLocal();state[name].push({...doc});await save();return doc;
  },
  async update(name,id,patch){
    if(!names.includes(name))throw Error('Invalid collection');
    if(postgresMode){
      const payload=cleanPayload(patch);
      if(!Object.keys(payload).length)return this.byId(name,id);
      const result=await getPgPool().query(`UPDATE ${pgTables[name]} SET payload=payload || $2::jsonb WHERE id=$1 RETURNING id,payload`,[String(id),JSON.stringify(payload)]);
      return pgWrap(result.rows[0]);
    }
    if(mongoMode){const x=await models[name].findByIdAndUpdate(id,{$set:patch},{new:true}).lean();return wrap(x);}
    await refreshLocal();const x=state[name].find(d=>d.id===id);if(!x)return null;Object.assign(x,patch);await save();return {...x};
  }
};

export const storageCollections=Object.freeze([...legacyNames]);
export const allStorageCollections=Object.freeze([...names]);
export const postgresTableForCollection=name=>pgTables[name]||null;
