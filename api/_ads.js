const CATS = ['Food', 'Fashion', 'Electronics', 'Books', 'Services', 'Beauty', 'Other'];
let cache = { at: 0, rows: null };
function clean(d) {
  const a = d.data();
  return { id: d.id, uid: a.uid, name: a.name || '', photo: a.photo || '', title: a.title, price: a.price || '', desc: a.desc || '', cat: a.cat || '', img: a.img || '', createdAt: a.createdAt, expiresAt: a.expiresAt };
}
async function listActive(J) {
  if (cache.rows && Date.now() - cache.at < 45000) return cache.rows;
  const s = await J.fdb.collection('ads').where('expiresAt', '>', Date.now()).limit(100).get();
  const rows = s.docs.filter(function (d) { return d.data().status === 'active'; }).map(clean);
  rows.sort(function (x, y) { return y.createdAt - x.createdAt; });
  cache = { at: Date.now(), rows: rows };
  return rows;
}
module.exports = async function (J, user, b) {
  try {
    if (b.action === 'ads_list') return { data: await listActive(J) };
    if (b.action === 'ads_create') {
      const title = String(b.title || '').trim().slice(0, 80);
      if (title.length < 3) return { error: 'Add a title', _s: 400 };
      const desc = String(b.desc || '').trim().slice(0, 300);
      const price = String(b.price || '').trim().slice(0, 40);
      const cat = CATS.indexOf(b.cat) > -1 ? b.cat : 'Other';
      const img = String(b.img || '').slice(0, 500);
      if (img && !/^https:\/\/res\.cloudinary\.com\//.test(img)) return { error: 'Bad photo', _s: 400 };
      const day = new Date().toISOString().slice(0, 10);
      const rl = J.fdb.doc('adRate/' + user.uid + '_' + day);
      const rs = await rl.get();
      const n = rs.exists ? (rs.data().n || 0) : 0;
      if (n >= 5) return { error: 'You can post 5 ads a day', _s: 429 };
      const mine = await J.fdb.collection('ads').where('uid', '==', user.uid).get();
      const live = mine.docs.filter(function (d) { return d.data().status === 'active' && d.data().expiresAt > Date.now(); }).length;
      if (live >= 3) return { error: 'You already have 3 live ads. Remove one first.', _s: 409 };
      let name = 'Seller', photo = '';
      try {
        const u = await J.fdb.doc('users/' + user.uid).get();
        if (u.exists) { name = u.data().name || u.data().displayName || name; photo = u.data().photoURL || u.data().photo || ''; }
      } catch (e) {}
      await J.fdb.collection('ads').add({ uid: user.uid, name: name, photo: photo, title: title, desc: desc, price: price, cat: cat, img: img, status: 'active', createdAt: Date.now(), expiresAt: Date.now() + 7 * 86400000 });
      await rl.set({ n: n + 1, uid: user.uid });
      cache.rows = null;
      return { ok: true };
    }
    if (b.action === 'ads_remove') {
      const ref = J.fdb.doc('ads/' + String(b.id || ''));
      const s = await ref.get();
      if (!s.exists || s.data().uid !== user.uid) return { error: 'Not found', _s: 404 };
      await ref.update({ status: 'removed' });
      cache.rows = null;
      return { ok: true };
    }
    return null;
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
