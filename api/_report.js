module.exports = async function (J, user, b) {
  { const m = await require('./_msg')(J, user, b); if (m) return m; }
  { const m2 = await require('./_ads')(J, user, b); if (m2) return m2; }
  if (b.action !== 'report') return null;
  try {
    const kind = b.kind === 'user' ? 'user' : 'post';
    const target = String(b.targetId || '').slice(0, 128);
    const reason = String(b.reason || '').slice(0, 40);
    const note = String(b.note || '').slice(0, 300);
    if (!target || !reason) return { error: 'Bad request', _s: 400 };
    const day = new Date().toISOString().slice(0, 10);
    const rl = J.fdb.doc('reportRate/' + user.uid + '_' + day);
    const s = await rl.get();
    const n = s.exists ? (s.data().n || 0) : 0;
    if (n >= 20) return { error: 'Too many reports today', _s: 429 };
    const ref = J.fdb.doc('contentReports/' + user.uid + '_' + kind + '_' + target);
    const ex = await ref.get();
    if (ex.exists) return { ok: true, dup: true };
    await rl.set({ n: n + 1, uid: user.uid });
    await ref.set({ kind: kind, targetId: target, reason: reason, note: note, by: user.uid, status: 'open', createdAt: Date.now() });
    await J.push(process.env.ADMIN_UID, '🚩 New report', reason + ' · open the admin page to review');
    return { ok: true };
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
