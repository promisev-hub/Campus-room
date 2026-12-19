const S = require('./_shared');
const fdb = (S.db && typeof S.db.collection === 'function') ? S.db : S.admin.firestore();
const FV = S.admin.firestore.FieldValue;
const DAY = 24 * 3600 * 1000;
const START = Date.parse(process.env.PREMIUM_START || '2026-12-07T00:00:00Z');
const CAP = parseInt(process.env.FREE_DAILY_QUESTIONS || '40', 10);
function isAdmin(u) { return !!u && u === process.env.ADMIN_UID; }
async function access(u) {
  if (isAdmin(u)) return { active: true, mode: 'admin', expiresAt: null };
  const s = await fdb.doc('jambAccess/' + u).get();
  const paid = s.exists ? (s.data().expiresAt || 0) : 0;
  if (paid > Date.now()) return { active: true, mode: 'paid', expiresAt: paid };
  const TRIAL_DAYS = parseInt(process.env.JAMB_TRIAL_DAYS || '14', 10);
  const tref = fdb.doc('jambTrial/' + u);
  const ts = await tref.get();
  let start = ts.exists ? (ts.data().start || 0) : 0;
  if (!start) { start = Date.now(); await tref.set({ uid: u, start: start }); }
  const trialEnds = start + TRIAL_DAYS * DAY;
  if (trialEnds > Date.now()) return { active: true, mode: 'trial', expiresAt: trialEnds };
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
async function saveToken(u, token) {
  await fdb.doc('pushTokens/' + u).set({ tokens: FV.arrayUnion(token), updatedAt: Date.now() }, { merge: true });
}
async function push(uid, title, body, extra) {
  try {
    if (!uid) return { tokens: 0, ok: 0, fail: 0, codes: [] };
    const ref = fdb.doc('pushTokens/' + uid);
    const s = await ref.get();
    const tokens = s.exists ? (s.data().tokens || []) : [];
    if (!tokens.length) return { tokens: 0, ok: 0, fail: 0, codes: [] };
    const r = await S.admin.messaging().sendEachForMulticast({
      tokens: tokens,
      data: Object.assign({ title: String(title), body: String(body), url: '/' }, extra || {}),
      webpush: { headers: { Urgency: 'high', TTL: '86400' } }
    });
    const bad = []; const codes = [];
    r.responses.forEach(function (x, i) {
      const c = (x.error && x.error.code) || '';
      if (c) codes.push(c.replace('messaging/', '') + ': ' + String((x.error && x.error.message) || '').slice(0, 140));
      if (!x.success && /not-registered|invalid-registration|invalid-argument/.test(c)) bad.push(tokens[i]);
    });
    if (bad.length) await ref.update({ tokens: FV.arrayRemove.apply(FV, bad) });
    return { tokens: tokens.length, ok: r.successCount, fail: r.failureCount, codes: codes };
  } catch (e) { return { tokens: -1, ok: 0, fail: 0, codes: ['server-error'] }; }
}
function parse(req) {
  try { return typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {}); } catch (e) { return {}; }
}
module.exports = { S, fdb, isAdmin, access, useQuestions, saveToken, push, parse, CAP };
