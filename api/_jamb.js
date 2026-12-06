const S = require('./_shared');
const fdb = (S.db && typeof S.db.collection === 'function') ? S.db : S.admin.firestore();
const DAY = 24 * 3600 * 1000;
const START = Date.parse(process.env.PREMIUM_START || '2026-12-07T00:00:00Z');
const CAP = parseInt(process.env.FREE_DAILY_QUESTIONS || '40', 10);
function isAdmin(u) { return !!u && u === process.env.ADMIN_UID; }
async function access(u) {
  if (isAdmin(u)) return { active: true, mode: 'admin', expiresAt: null };
  const s = await fdb.doc('jambAccess/' + u).get();
  const paid = s.exists ? (s.data().expiresAt || 0) : 0;
  if (paid > Date.now()) return { active: true, mode: 'paid', expiresAt: paid };
  let created = 0;
  try { created = Date.parse((await S.admin.auth().getUser(u)).metadata.creationTime) || 0; } catch (e) {}
  if (created && created < START) return { active: true, mode: 'existing', expiresAt: null };
  const trialEnds = created + 90 * DAY;
  if (created && trialEnds > Date.now()) return { active: true, mode: 'trial', expiresAt: trialEnds };
  return { active: false, mode: 'none', expiresAt: paid || null };
}
async function useQuestions(u, n) {
  const d = new Date().toISOString().slice(0, 10);
  const ref = fdb.doc('jambUsage/' + u + '_' + d);
  const s = await ref.get();
  const used = s.exists ? (s.data().count || 0) : 0;
  if (used + n > CAP) return false;
  await ref.set({ count: used + n, uid: u, day: d });
  return true;
}
function parse(req) {
  try { return typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch (e) { return {}; }
}
module.exports = { S, fdb, isAdmin, access, useQuestions, parse, CAP };
