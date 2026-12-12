const WAT = 3600000;
function parseDay(v) {
  const s = String(v == null ? '' : v).trim().toLowerCase().slice(0, 3);
  return ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(s);
}
function parseTime(v) {
  const m = /(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(String(v || ''));
  if (!m) return null;
  let h = +m[1];
  const mi = +m[2];
  const ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23 || mi > 59) return null;
  return { h: h, mi: mi };
}
function nextStart(day, h, mi, lead) {
  const now = Date.now();
  const w = new Date(now + WAT);
  let start = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), h, mi) - WAT;
  start += ((day - w.getUTCDay() + 7) % 7) * 86400000;
  if (start - lead * 60000 <= now) start += 7 * 86400000;
  return start;
}
module.exports = async function (J, user, b) {
  try {
    if (b.action === 'message') {
      const chatId = String(b.chatId || '').slice(0, 200);
      if (!chatId) return { error: 'Bad request', _s: 400 };
      const hour = new Date().toISOString().slice(0, 13);
      const rl = J.fdb.doc('msgRate/' + user.uid + '_' + hour);
      const rs = await rl.get();
      const n = rs.exists ? (rs.data().n || 0) : 0;
      if (n >= 600) return { error: 'Slow down', _s: 429 };
      await rl.set({ n: n + 1, uid: user.uid });
      const cd = await J.fdb.doc('chats/' + chatId).get();
      const cdata = cd.exists ? cd.data() : {};
      const members = Array.isArray(cdata.members) ? cdata.members : chatId.split('_');
      if (members.indexOf(user.uid) < 0) return { error: 'Not a member', _s: 403 };
      const others = members.filter(function (x) { return x !== user.uid; }).slice(0, 50);
      let name = 'Someone';
      try {
        const u = await J.fdb.doc('users/' + user.uid).get();
        if (u.exists) name = u.data().name || u.data().displayName || user.name || name;
      } catch (e) {}
      const title = (members.length > 2 && cdata.name) ? name + ' · ' + cdata.name : name;
      const text = String(b.text || '').slice(0, 100) || 'New message';
      await Promise.all(others.map(function (o) { return J.push(o, title, text, { tag: 'chat_' + chatId }); }));
      return { ok: true };
    }
    if (b.action === 'sched_sync') {
      const items = Array.isArray(b.items) ? b.items.slice(0, 40) : [];
      const col = J.fdb.collection('schedAlerts');
      const old = await col.where('uid', '==', user.uid).get();
      const batch = J.fdb.batch();
      old.docs.forEach(function (d) { batch.delete(d.ref); });
      items.forEach(function (it, i) {
        const day = parseDay(it.day);
        const t = parseTime(it.time);
        if (day < 0 || !t) return;
        const course = String(it.course || 'Class').slice(0, 60);
        [['l', 10], ['s', 0]].forEach(function (k) {
          batch.set(col.doc(user.uid + '_' + i + '_' + k[0]), { uid: user.uid, course: course, kind: k[0], day: day, h: t.h, mi: t.mi, lead: k[1], fireAt: nextStart(day, t.h, t.mi, k[1]) - k[1] * 60000 });
        });
      });
      await batch.commit();
      return { ok: true };
    }
    return null;
  } catch (e) {
    return { error: 'Server error', _s: 500 };
  }
};
