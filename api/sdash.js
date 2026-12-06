module.exports = async (req, res) => {
  const key = process.env.SDASH_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing SDASH_API_KEY' });
  const q = Object.assign({}, req.query);
  const v = /^v[1-4]$/.test(q.v) ? q.v : 'v1';
  delete q.v;
  const qs = new URLSearchParams(q).toString();
  try {
    const r = await fetch('https://www.sdashapi.com/api/' + v + '/q?' + qs, {
      headers: { AccessToken: key }
    });
    const text = await r.text();
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    if (r.status === 200) res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: 'Upstream failed' });
  }
};
