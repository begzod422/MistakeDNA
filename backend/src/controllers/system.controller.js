import {getStorageHealth,mongoMode,postgresMode} from '../storage.js';
import {connectionState} from '../runtime-config.js';
import {production} from '../config/env.js';

export const health = (req,res)=>{
 const health=getStorageHealth();
 const state=connectionState(health.mode,health.readyState);
 res.status(state.ok?200:503).json({ok:state.ok,storage:state.storage});
};

export const config = (req,res)=>res.json({demo:!production&&((!mongoMode&&!postgresMode && process.env.SEED_DEMO!=='false')||process.env.SEED_DEMO==='true'),aiEnabled:!!process.env.OPENAI_API_KEY,teacherRegistrationEnabled:!!process.env.TEACHER_INVITE_CODE?.trim(),subjects:['English']});
