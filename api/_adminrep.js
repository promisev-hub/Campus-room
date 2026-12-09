module.exports = async function (J, b) {
  try {
    if (b.action === 'rep_list') {
      const s = await J.fdb.collection('contentReports').where('status', '==', 'open').limit(50).get();
      const rows = [];
      for (const d of s.docs) {
        const r = d.data();
        let preview = '';
        try {
          if (r.kind === 'post') {
            const p = await J.fdb.doc('posts/' + r.targetId).get();
            preview = p.exists ? ((p.data().name || '') + ': ' + String(p.data().text || '').slice(0, 160)) : '(post already deleted)';
          } else {
            const u = await J.fdb.doc('users/' + r.targetId).get();
            preview = u.exists ? ((u.data().name || '') + ' @' + (u.data().username || '')) : '(account not found)';
          }
        } catch (e) {}
        rows.push({ id: d.id, kind: r.kind, targetId: r.targetId, reason: r.reason, note: r.note || '', createdAt: r.createdAt, preview: preview });
      }
      rows.sort(function (x, y) { return y.createdAt - x.createdAt; });
      return { data: rows };
    }
    if (b.action === 'rep_resolve') {
      const ref = J.fdb.doc('contentReports/' + String(b.id || ''));
      const s = await ref.get();
      if (!s.exists) return { error: 'Not found', _s: 404 };
      const r = s.data();
      const act = String(b.decision || '');
      if (act === 'remove' && r.kind === 'post') {
        const pr = J.fdb.doc('posts/' + r.targetId);
        const p = await pr.get();
        if (p.exists) {
          const owner = p.data().uid;
          await pr.delete();
          if (owner) await J.push(owner, 'Your post was removed', 'It went against the CampusRoom community rules.');
        }
      } else if (act === 'disable' && r.kind === 'user') {
        await J.S.admin.auth().updateUser(r.targetId, { disabled: true });
      } else if (act !== 'dismiss') {
        return { error: 'Bad action', _s: 400 };
      }
      await ref.update({ status: act === 'dismiss' ? 'dismissed' : 'actioned', decidedAt: Date.now(), action: act });
      return { ok: true };
    }
    return null;
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
