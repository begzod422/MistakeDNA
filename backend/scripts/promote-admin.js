import 'dotenv/config';
import {randomUUID} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {initializeStore,store,closeStore} from '../src/storage.js';

const email=String(process.argv[2]||'').trim().toLowerCase();
const deployment=String(process.env.MISTAKEDNA_DEPLOYMENT_ENV||'').trim().toLowerCase();
const allowed=process.env.MISTAKEDNA_ALLOW_ADMIN_BOOTSTRAP==='staging-only';
if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
 console.error('Usage: node backend/scripts/promote-admin.js existing-user@example.com');process.exit(2);
}
if(deployment!=='staging'||!allowed){
 console.error('REFUSED: admin bootstrap is allowed only when MISTAKEDNA_DEPLOYMENT_ENV=staging and MISTAKEDNA_ALLOW_ADMIN_BOOTSTRAP=staging-only.');process.exit(3);
}
const confirmation=`PROMOTE ADMIN TO ${email}`;
const rl=createInterface({input:stdin,output:stdout});
try{
 const answer=await rl.question(`This changes an existing account role on STAGING only.\nType exactly: ${confirmation}\n> `);
 if(answer.trim()!==confirmation)throw new Error('Confirmation did not match; no changes made.');
 await initializeStore();
 const user=(await store.all('users')).find(x=>String(x.email||'').toLowerCase()===email);
 if(!user)throw new Error('User not found. Register this email through the normal signup flow first.');
 if(user.role==='admin'){console.log('Account is already an admin.');}
 else{
  await store.update('users',user.id,{role:'admin',roleUpdatedAt:new Date().toISOString(),roleUpdatedBy:'staging-bootstrap'});
  await store.insert('adminAuditLogs',{id:randomUUID(),userId:user.id,action:'admin_role_granted',targetType:'user',targetId:user.id,details:{email,deployment:'staging'},createdAt:new Date().toISOString()});
  console.log(`Admin role granted to ${email} on STAGING.`);
 }
}catch(error){console.error(error.message);process.exitCode=1;}
finally{rl.close();await closeStore().catch(()=>{});}
