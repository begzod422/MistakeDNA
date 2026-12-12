import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeStore,store} from '../src/storage.js';
import {startSession,rotateSession,endSession,verifyAccessToken} from '../src/services/token.service.js';

await initializeStore();
const makeUser=async()=>{const user={id:'tok-'+Math.random().toString(16).slice(2),name:'T',email:'t@t.t',role:'student',classIds:[]};await store.insert('users',user);return user;};

test('access token is short-lived and refresh token is rejected as access',async()=>{
  const user=await makeUser();const {access,refresh}=await startSession(user);
  assert.equal(verifyAccessToken(access).sub,user.id);
  assert.equal(verifyAccessToken(refresh),null);
  assert.equal(verifyAccessToken('garbage'),null);
});
test('refresh token rotates and cannot be used twice',async()=>{
  const user=await makeUser();const {refresh}=await startSession(user);
  const next=await rotateSession(refresh);
  assert.ok(next&&next.access&&next.refresh&&next.refresh!==refresh);
  assert.equal(await rotateSession(refresh),null);
  assert.ok(await rotateSession(next.refresh));
});
test('logout revokes the refresh token and only hashes are stored',async()=>{
  const user=await makeUser();const {refresh}=await startSession(user);
  const stored=await store.byId('users',user.id);
  assert.ok(!JSON.stringify(stored.refreshTokens).includes(refresh));
  await endSession(refresh);
  assert.equal(await rotateSession(refresh),null);
});
test('at most five devices stay signed in',async()=>{
  const user=await makeUser();for(let i=0;i<7;i++)await startSession(await store.byId('users',user.id));
  assert.equal((await store.byId('users',user.id)).refreshTokens.length,5);
});
