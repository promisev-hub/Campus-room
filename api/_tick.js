module.exports = async function (req, res) {
  const J = require('./_jamb');
  if (!process.env.CRON_SECRET || req.query.tick !== process.env.CRON_SECRET) return res.status(403).json({ error: 'No' });
  try {
    const now = Date.now();
    const WEEK = 7 * 86400000;
    const s = await J.fdb.collection('schedAlerts').where('fireAt', '<=', now).limit(60).get();
    const docs = s.docs;
    let sent = 0;
    for (let i = 0; i < docs.length; i += 15) {
      await Promise.all(docs.slice(i, i + 15).map(async function (d) {
        const a = d.data();
        let next = a.fireAt + WEEK;
        while (next <= now) next += WEEK;
        await d.ref.update({ fireAt: next });
        if (now - a.fireAt > 30 * 60000) return;
        const body = a.kind === 'l' ? 'Starts in ' + a.lead + ' minutes' : 'Class is starting now';
        await J.push(a.uid, '⏰ ' + a.course, body, { always: '1', tag: 'sched_' + d.id });
        sent++;
      }));
    }
    res.json({ ok: true, due: docs.length, sent: sent });
  } catch (e) {
    res.status(500).json({ error: 'Server error' });
  }
};
