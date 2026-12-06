module.exports = async (req, res) => {
  const key = process.env.SDASH_API_KEY;
  if (!key) return res.status(500).json({ error: 'Missing SDASH_API_KEY' });
  const qs = new URLSearchParams(req.query).toString();
  try {
    const r = await fetch('https://www.sdashapi.com/api/v4/q?' + qs, {
      headers: { AccessToken: key }
    });
    const text = await r.text();
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.setHeader('Cache-Control', 's-maxage=3600');
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: 'Upstream failed' });
  }
};
