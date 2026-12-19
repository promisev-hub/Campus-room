const J = require('./_jamb');
/* crcall: push for calls (ringing + missed). The server checks the call is really the caller's. */
async function alertTest(user, res) {
  try {
    const hour = new Date().toISOString().slice(0, 13);
    const rl = J.fdb.doc('pushRate/' + user.uid + '_test_' + hour);
    const rs = await rl.get(); const n = rs.exists ? (rs.data().n || 0) : 0;
    if (n >= 10) return res.status(429).json({ error: 'Slow down' });
    await rl.set({ n: n + 1, uid: user.uid });
    const sent = await J.push(user.uid, 'Test call alert', 'If you can see this, call alerts work on this phone', { type: 'call', tag: 'call-test', url: '/', always: '1' });
    let sp = ''; try { sp = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}').project_id || ''; } catch (_) {}
    return res.json({ ok: true, sent: sent, serverProject: sp });
  } catch (e) { return res.status(500).json({ error: 'Server error' }); }
}
async function callPush(b, user, res) {
  try {
    const id = String(b.callId || '').slice(0, 128);
    const kind = b.kind === 'missed' ? 'missed' : 'ring';
    if (!id) return res.status(400).json({ error: 'Bad request' });
    const cs = await J.fdb.doc('calls/' + id).get();
    if (!cs.exists) return res.status(404).json({ error: 'No such call' });
    const c = cs.data();
    if (c.callerId !== user.uid || !c.calleeId) return res.status(403).json({ error: 'Not allowed' });
    const made = c.createdAt && c.createdAt.toMillis ? c.createdAt.toMillis() : 0;
    if (!made || Date.now() - made > 180000) return res.json({ ok: true, skipped: 'old' });
    const hour = new Date().toISOString().slice(0, 13);
    const rl = J.fdb.doc('pushRate/' + user.uid + '_call_' + hour);
    const rs = await rl.get();
    const n = rs.exists ? (rs.data().n || 0) : 0;
    if (n >= 80) return res.status(429).json({ error: 'Slow down' });
    await rl.set({ n: n + 1, uid: user.uid });
    const word = c.type === 'video' ? 'video' : 'voice';
    const name = String(c.callerName || user.name || 'Someone').slice(0, 60);
    if (kind === 'ring') {
      if (c.status !== 'ringing') return res.json({ ok: true, skipped: 'not ringing' });
      await J.push(c.calleeId, name + ' is calling you', 'Incoming ' + word + ' call - tap to answer', { type: 'call', tag: 'call-' + id, url: '/?call=' + id });
    } else {
      if (c.startedAt || ['accepted', 'declined', 'busy'].indexOf(c.status) > -1) return res.json({ ok: true, skipped: 'answered' });
      await J.push(c.calleeId, 'Missed ' + word + ' call', 'from ' + name, { type: 'missedcall', tag: 'call-' + id, url: '/?missed=' + id });
    }
    return res.json({ ok: true });
  } catch (e) { return res.status(500).json({ error: 'Server error' }); }
}

const TEXT = { like: 'liked your post', comment: 'commented on your post', reply: 'replied to your comment', share: 'shared your post', follow: 'sent you a friend request', friend: 'accepted your friend request', message: 'sent you a message' };
module.exports = async (req, res) => {
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(401).json({ error: 'Please sign in' }); }
  const b = J.parse(req); if (b.action === 'callpush') return callPush(b, user, res); if (b.action === 'alerttest') return alertTest(user, res); { const o = await require('./_report')(J, user, b); if (o) return res.status(o._s || 200).json(o); }
  const to = String(b.toUid || '');
  if (!to || to === user.uid || to.length > 128) return res.status(400).json({ error: 'Bad request' });
  const hour = new Date().toISOString().slice(0, 13);
  const rl = J.fdb.doc('pushRate/' + user.uid + '_' + hour);
  const s = await rl.get();
  const n = s.exists ? (s.data().n || 0) : 0;
  if (n >= 120) return res.status(429).json({ error: 'Slow down' });
  await rl.set({ n: n + 1, uid: user.uid });
  let name = 'Someone';
  try {
    const u = await J.fdb.doc('users/' + user.uid).get();
    if (u.exists) name = u.data().name || u.data().displayName || user.name || name;
  } catch (e) {}
  const what = TEXT[String(b.type || '')] || 'sent you a notification';
  await J.push(to, name + ' ' + what, String(b.text || '').slice(0, 100));
  res.json({ ok: true });
};
