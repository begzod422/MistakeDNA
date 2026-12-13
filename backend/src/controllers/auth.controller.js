import {store} from '../storage.js';
import {isBanned} from '../services/ban.service.js';
import {asyncRoute,bad,safeUser} from '../utils/http.js';
import {registerUser,authenticate,confirmEmail,resetPassword,findUserByEmail} from '../services/auth.service.js';
import {sendCodeEmail} from '../services/email-code.service.js';
import {emailVerificationRequired} from '../config/env.js';
import {startSession,rotateSession,endSession,verifyAccessToken,setAuthCookies,clearAuthCookies} from '../services/token.service.js';

const respondWithSession = async (res, user, status = 200) => {
  setAuthCookies(res, await startSession(user));
  return res.status(status).json({user: safeUser(user)});
};

export const register = asyncRoute(async (req, res) => {
  const result = await registerUser(req.body);
  if (result.error) return bad(res, result.status, result.error);
  if (!emailVerificationRequired) return respondWithSession(res, result.user);
  // The account exists but cannot sign in until the emailed code is confirmed.
  let mailFailed = false;
  try { await sendCodeEmail(result.user, 'verify'); } catch (error) { mailFailed = true; console.warn('Verification email was not delivered:', error.message); }
  res.status(202).json({verificationRequired: true, email: result.user.email, mailFailed});
});

export const login = asyncRoute(async (req, res) => {
  const result = await authenticate(req.body?.email, req.body?.password);
  if (result.error === 'Email not verified') {
    // Correct password but unconfirmed address: send a fresh code and let the client open the code screen.
    void sendCodeEmail(result.user, 'verify').catch(e => console.warn('Verification email was not delivered:', e.message));
    return bad(res, 403, 'Email not verified');
  }
  if (result.error) return bad(res, result.status, result.error, result.ban ? {ban: result.ban} : {});
  return respondWithSession(res, result.user);
});

// Exchanges a valid refresh token for a new access + refresh pair (rotation).
export const refresh = asyncRoute(async (req, res) => {
  const session = await rotateSession(req.cookies.md_refresh);
  if (!session) {
    clearAuthCookies(res);
    return bad(res, 401, 'Session expired');
  }
  setAuthCookies(res, session);
  res.json({user: safeUser(session.user)});
});

export const logout = asyncRoute(async (req, res) => {
  await endSession(req.cookies.md_refresh);
  clearAuthCookies(res);
  res.json({ok: true});
});

// Safe public session check for login/register pages: anonymous visitors are normal (never a 401).
// If only the refresh cookie is still valid, the session is renewed here.
export const session = asyncRoute(async (req, res) => {
  const payload = req.cookies.md_access ? verifyAccessToken(req.cookies.md_access) : null;
  if (payload) {
    const user = await store.byId('users', payload.sub);
    if (user && !isBanned(user)) return res.json({user: safeUser(user)});
  }
  if (req.cookies.md_refresh) {
    const renewed = await rotateSession(req.cookies.md_refresh);
    if (renewed) {
      setAuthCookies(res, renewed);
      return res.json({user: safeUser(renewed.user)});
    }
    clearAuthCookies(res);
  }
  res.json({user: null});
});

export const me = (req, res) => res.json({user: safeUser(req.user)});

export const preferences = asyncRoute(async(req,res)=>{
 const patch={};
 if(req.body?.locale!==undefined){if(!['ru','uz','en'].includes(req.body.locale))return bad(res,400,'Invalid language');patch.locale=req.body.locale;}
 if(req.body?.theme!==undefined){if(!['light','dark'].includes(req.body.theme))return bad(res,400,'Invalid theme');patch.theme=req.body.theme;}
 if(req.body?.name!==undefined){if(typeof req.body.name!=='string'||req.body.name.trim().length<2||req.body.name.length>60)return bad(res,400,'Invalid name');patch.name=req.body.name.trim();}
 const user=await store.update('users',req.user.id,patch);res.json({user:safeUser(user)});
});

export const verifyEmail = asyncRoute(async (req, res) => {
  const result = await confirmEmail(req.body?.email, req.body?.code);
  if (result.error) return bad(res, result.status, result.error);
  return respondWithSession(res, result.user);
});

// Always answers {ok:true}, so it never reveals whether an address is registered.
// Mail is sent after the response for the same reason: sending time must not give the answer away.
export const resendCode = asyncRoute(async (req, res) => {
  const user = await findUserByEmail(req.body?.email);
  if (user && user.emailVerified === false) void sendCodeEmail(user, 'verify').catch(e => console.warn('Verification email was not delivered:', e.message));
  res.json({ok: true});
});

export const forgotPassword = asyncRoute(async (req, res) => {
  const user = await findUserByEmail(req.body?.email);
  if (user && !isBanned(user)) void sendCodeEmail(user, 'reset').catch(e => console.warn('Reset email was not delivered:', e.message));
  res.json({ok: true});
});

export const resetPasswordWithCode = asyncRoute(async (req, res) => {
  const result = await resetPassword(req.body?.email, req.body?.code, req.body?.password);
  if (result.error) return bad(res, result.status, result.error);
  res.json({ok: true});
});
