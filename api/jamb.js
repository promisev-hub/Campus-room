const J = require('./_jamb');
module.exports = async (req, res) => {
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(e.status || 401).json({ error: e.message || 'Please sign in' }); }
  const u = user.uid;
  const b = J.parse(req);
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (b.action === 'status') {
      const a = await J.access(u);
      const p = await J.fdb.collection('jambPayments').where('uid', '==', u).where('status', '==', 'pending').limit(1).get();
      return res.json({ active: a.active, mode: a.mode, expiresAt: a.expiresAt, pending: !p.empty, price: process.env.JAMB_PRICE || '', bank: process.env.JAMB_BANK_INFO || '', admin: J.isAdmin(u), email: user.email || '' });
    }
    if (b.action === 'pay') {
      const ref = String(b.ref || '').trim().slice(0, 100);
      const name = String(b.name || '').trim().slice(0, 100);
      if (!ref || !name) return res.status(400).json({ error: 'Enter your name and the transfer reference' });
      const p = await J.fdb.collection('jambPayments').where('uid', '==', u).where('status', '==', 'pending').limit(1).get();
      if (!p.empty) return res.status(409).json({ error: 'You already have a payment waiting for approval' });
      await J.fdb.collection('jambPayments').add({ uid: u, ref: ref, name: name, status: 'pending', createdAt: Date.now(), amount: process.env.JAMB_PRICE || '' });
      await J.push(process.env.ADMIN_UID, '💳 JAMB payment waiting', name + ' says they paid. Open the admin page to approve.');
      return res.json({ ok: true });
    }
    if (b.action === 'list' || b.action === 'decide' || b.action === 'grant') {
      if (!J.isAdmin(u)) return res.status(403).json({ error: 'Admin only' });
      if (b.action === 'list') {
        const hist = b.status === 'history';
        const q = hist
          ? J.fdb.collection('jambPayments').where('status', 'in', ['approved', 'rejected']).limit(100)
          : J.fdb.collection('jambPayments').where('status', '==', 'pending');
        const s = await q.get();
        const rows = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
        rows.sort(function (x, y) { return (y.decidedAt || y.createdAt || 0) - (x.decidedAt || x.createdAt || 0); });
        return res.json({ data: rows });
      }
      if (b.action === 'grant') {
        const email = String(b.email || '').trim().toLowerCase();
        const days = Math.min(365, Math.max(1, parseInt(b.days, 10) || 30));
        let target;
        try { target = await J.S.admin.auth().getUserByEmail(email); }
        catch (e) { return res.status(404).json({ error: 'No account with that email' }); }
        const ar = J.fdb.doc('jambAccess/' + target.uid);
        const cur = await ar.get();
        const base = Math.max(Date.now(), cur.exists ? (cur.data().expiresAt || 0) : 0);
        const until = base + days * 24 * 3600 * 1000;
        await ar.set({ expiresAt: until, updatedAt: Date.now() });
        await J.fdb.collection('jambPayments').add({ uid: target.uid, name: email, ref: 'manual grant (' + days + ' days)', status: 'approved', createdAt: Date.now(), decidedAt: Date.now(), amount: '' });
        await J.push(target.uid, '✅ JAMB Practice unlocked', 'You have ' + days + ' days of access.');
        return res.json({ ok: true, until: until });
      }
      if (!b.id) return res.status(400).json({ error: 'Missing id' });
      const ref = J.fdb.collection('jambPayments').doc(String(b.id));
      const s = await ref.get();
      if (!s.exists || s.data().status !== 'pending') return res.status(404).json({ error: 'Not pending' });
      const who = s.data().uid;
      if (b.decision === 'approve') {
        const ar = J.fdb.doc('jambAccess/' + who);
        const cur = await ar.get();
        const base = Math.max(Date.now(), cur.exists ? (cur.data().expiresAt || 0) : 0);
        await ar.set({ expiresAt: base + 30 * 24 * 3600 * 1000, updatedAt: Date.now() });
        await ref.update({ status: 'approved', decidedAt: Date.now() });
        await J.push(who, '✅ JAMB Practice unlocked', 'Your payment was approved. You have 30 days of access.');
      } else if (b.decision === 'reject') {
        await ref.update({ status: 'rejected', decidedAt: Date.now() });
        await J.push(who, 'JAMB payment not approved', 'We could not confirm your transfer. Please check the details and try again.');
      } else {
        return res.status(400).json({ error: 'Bad decision' });
      }
      return res.json({ ok: true });
    }
    return res.status(400).json({ error: 'Unknown action' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
};
