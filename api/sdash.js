const J = require('./_jamb');
var ALLOWED = { 'q': 1, 'novels': 1, 'novel': 1, 'novel/q': 1 };
var PARAMS = ['subject', 'limit', 'page', 'sort', 'order', 'year', 'examtype', 'novel_id', 'id', 'slug', 'field', 'chapter'];
module.exports = async (req, res) => {
  if (J.S.cors(req, res)) return;
  const key = process.env.SDASH_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing SDASH_API_KEY' });
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(e.status || 401).json({ error: e.message || 'Please sign in' }); }
  const a = await J.access(user.uid);
  if (!a.active) return res.status(402).json({ error: 'Your free period has ended. Unlock JAMB Practice to continue.', locked: true });
  const b = J.parse(req);
  const v = /^v[1-4]$/.test(b.v) ? b.v : 'v1';
  const ep = Object.prototype.hasOwnProperty.call(ALLOWED, b.ep) ? b.ep : 'q';
  const q = {};
  PARAMS.forEach(function (k) { if (b[k] !== undefined && b[k] !== null && b[k] !== '') q[k] = String(b[k]); });
  const n = Math.min(40, Math.max(1, parseInt(q.limit, 10) || 10));
  if (q.limit || ep === 'q' || ep === 'novel/q') q.limit = String(n);
  if (q.page) q.page = String(Math.min(50, Math.max(1, parseInt(q.page, 10) || 1)));
  if ((a.mode === 'trial' || a.mode === 'existing') && (ep === 'q' || ep === 'novel/q')) {
    const ok = await J.useQuestions(user.uid, n);
    if (!ok) return res.status(429).json({ error: 'You have reached today\'s free limit of ' + J.CAP + ' questions. Come back tomorrow, or unlock premium for unlimited practice.' });
  }
  try {
    const r = await fetch('https://www.sdashapi.com/api/' + v + '/' + ep + '?' + new URLSearchParams(q).toString(), {
      headers: { AccessToken: key }
    });
    const text = await r.text();
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: 'Upstream failed' });
  }
};
