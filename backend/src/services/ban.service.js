import {store} from '../storage.js';

// A ban is a user with status "suspended". suspendedUntil is an ISO date; an empty value means "until an admin lifts it".
// Once the date has passed the ban counts as over, and the status is set back to "active" the next time the user is seen.
export function banInfo(user) {
  if (!user || user.status !== 'suspended') return null;
  const until = user.suspendedUntil || null;
  if (until && Date.parse(until) <= Date.now()) return null;
  return {permanent: !until, until, reason: user.suspendReason || ''};
}

export const isBanned = user => !!banInfo(user);

// Returns the user with an expired ban cleared (and saved), or the same user when nothing changed.
export async function liftExpiredBan(user) {
  if (!user || user.status !== 'suspended' || banInfo(user)) return user;
  const patch = {status: 'active', suspendedUntil: null, suspendReason: null, statusUpdatedAt: new Date().toISOString()};
  await store.update('users', user.id, patch);
  return {...user, ...patch};
}
