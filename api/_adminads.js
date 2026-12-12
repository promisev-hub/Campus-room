module.exports = async function (J, b) {
  try {
    if (b.action === 'ads_admin_list') {
      const s = await J.fdb.collection('ads').where('expiresAt', '>', Date.now()).limit(150).get();
      const rows = s.docs.filter(function (d) { return d.data().status === 'active'; }).map(function (d) { return Object.assign({ id: d.id }, d.data()); });
      rows.sort(function (x, y) { return y.createdAt - x.createdAt; });
      return { data: rows };
    }
    if (b.action === 'ads_admin_remove') {
      const ref = J.fdb.doc('ads/' + String(b.id || ''));
      const s = await ref.get();
      if (!s.exists) return { error: 'Not found', _s: 404 };
      const reason = String(b.reason || '').trim().slice(0, 200);
      await ref.update({ status: 'removed', removedReason: reason, removedAt: Date.now() });
      try { await J.push(s.data().uid, 'Your ad was removed', reason || 'It did not meet our rules.'); } catch (e) {}
      return { ok: true };
    }
    return null;
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
