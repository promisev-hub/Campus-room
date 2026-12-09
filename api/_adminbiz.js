module.exports = async function (J, b) {
  try {
    if (b.action === 'biz_list') {
      const s = await J.fdb.collection('users').where('biz.bizName', '!=', '').limit(300).get();
      const rows = s.docs.map(function (d) {
        const u = d.data(), z = u.biz || {};
        return { uid: d.id, owner: u.name || u.displayName || '', username: u.username || '', school: u.inst || '', role: u.role || '', bizName: z.bizName || '', bizType: z.bizType || '', bizDesc: z.bizDesc || '', bizPlace: z.bizPlace || '' };
      });
      return { data: rows };
    }
    if (b.action === 'biz_remove') {
      const uid = String(b.uid || '');
      if (!uid) return { error: 'Missing user', _s: 400 };
      const ref = J.fdb.doc('users/' + uid);
      const s = await ref.get();
      if (!s.exists || !(s.data().biz && s.data().biz.bizName)) return { error: 'No business found', _s: 404 };
      const reason = String(b.reason || '').trim().slice(0, 200);
      await J.fdb.collection('removedBusinesses').add({ uid: uid, biz: s.data().biz, reason: reason, removedAt: Date.now() });
      await ref.update({ biz: J.S.admin.firestore.FieldValue.delete() });
      await J.push(uid, 'Your business was removed from Market Square', reason || 'It did not meet our rules. You can edit it and add it again.');
      return { ok: true };
    }
    return null;
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
