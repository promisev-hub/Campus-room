const J = require('./_jamb');
module.exports = async (req, res) => {
  if (req.query && req.query.tick) return require('./_tick')(req, res);
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(e.status || 401).json({ error: e.message || 'Please sign in' }); }
  const b = J.parse(req);
  const token = String(b.token || '');
  if (b.action !== 'save' || token.length < 20 || token.length > 4096) return res.status(400).json({ error: 'Bad request' });
  try { await J.saveToken(user.uid, token); return res.json({ ok: true }); }
  catch (e) { return res.status(500).json({ error: 'Server error' }); }
};
