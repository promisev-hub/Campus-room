const J = require('./_jamb');
module.exports = async (req, res) => {
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(401).json({ error: 'Please sign in' }); }
  if (!J.isAdmin(user.uid)) return res.status(403).json({ error: 'Admin only' });
  const b = J.parse(req);
  const modErrs = [];
  const mods = [];
  try { mods.push(['adminbiz', require('./_adminbiz')]); } catch (e) { modErrs.push('adminbiz load: ' + ((e && (e.code || e.message)) || e)); }
  try { mods.push(['adminads', require('./_adminads')]); } catch (e) { modErrs.push('adminads load: ' + ((e && (e.code || e.message)) || e)); }
  try { mods.push(['adminrep', require('./_adminrep')]); } catch (e) { modErrs.push('adminrep load: ' + ((e && (e.code || e.message)) || e)); }
  for (const pair of mods) {
    try {
      const o = await pair[1](J, b);
      if (o) return res.status(o._s || 200).json(o);
    } catch (e) { modErrs.push(pair[0] + ': ' + ((e && (e.code || e.message)) || e)); }
  }
  try {
    if (b.action === 'users') {
      const r = await Promise.all([J.S.admin.auth().listUsers(1000), J.fdb.collection('users').limit(1000).get()]);
      const docs = {};
      r[1].docs.forEach(function (d) { docs[d.id] = d.data(); });
      const rows = r[0].users.map(function (u) {
        const d = docs[u.uid] || {};
        return { uid: u.uid, email: u.email || '', name: d.name || d.displayName || u.displayName || '', username: d.username || '', role: d.role || '', created: Date.parse(u.metadata.creationTime) || 0, lastSignIn: Date.parse(u.metadata.lastSignInTime) || 0, disabled: !!u.disabled };
      });
      rows.sort(function (x, y) { return y.created - x.created; });
      return res.json({ data: rows });
    }
    if (b.action === 'announce') {
      const title = String(b.title || '').trim().slice(0, 80);
      const body = String(b.body || '').trim().slice(0, 200);
      if (!title || !body) return res.status(400).json({ error: 'Enter a title and a message' });
      const aud = String(b.audience || 'all');
      let allow = null;
      if (aud !== 'all') {
        const q = await J.fdb.collection('users').where('role', '==', aud).get();
        allow = {};
        q.docs.forEach(function (d) { allow[d.id] = 1; });
      }
      const ts = await J.fdb.collection('pushTokens').get();
      const list = [];
      ts.docs.forEach(function (d) {
        if (allow && !allow[d.id]) return;
        (d.data().tokens || []).forEach(function (t) { list.push({ uid: d.id, token: t }); });
      });
      let sent = 0;
      const bad = {};
      for (let i = 0; i < list.length; i += 500) {
        const chunk = list.slice(i, i + 500);
        const r = await J.S.admin.messaging().sendEachForMulticast({
          tokens: chunk.map(function (x) { return x.token; }),
          data: { title: title, body: body, url: '/' },
          webpush: { headers: { Urgency: 'high', TTL: '86400' } }
        });
        r.responses.forEach(function (x, k) {
          if (x.success) sent++;
          else if (/not-registered|invalid-registration|invalid-argument/.test((x.error && x.error.code) || '')) {
            (bad[chunk[k].uid] = bad[chunk[k].uid] || []).push(chunk[k].token);
          }
        });
      }
      const FV = J.S.admin.firestore.FieldValue;
      for (const uid of Object.keys(bad)) {
        try { await J.fdb.doc('pushTokens/' + uid).update({ tokens: FV.arrayRemove.apply(FV, bad[uid]) }); } catch (e) {}
      }
      await J.fdb.collection('announcements').add({ title: title, body: body, audience: aud, sent: sent, createdAt: Date.now() });
      return res.json({ ok: true, sent: sent, phones: list.length });
    }
    return res.status(modErrs.length ? 500 : 400).json({ error: modErrs.length ? 'Server error (' + modErrs.join('; ') + ')' : 'Unknown action' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error: ' + ((e && (e.code || e.message)) || e) });
  }
};
