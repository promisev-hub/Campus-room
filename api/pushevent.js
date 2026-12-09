const J = require('./_jamb');
const TEXT = { like: 'liked your post', comment: 'commented on your post', reply: 'replied to your comment', share: 'shared your post', follow: 'sent you a friend request', friend: 'accepted your friend request', message: 'sent you a message' };
module.exports = async (req, res) => {
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(401).json({ error: 'Please sign in' }); }
  const b = J.parse(req); { const o = await require('./_report')(J, user, b); if (o) return res.status(o._s || 200).json(o); }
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
