const J = require('./_jamb');
module.exports = async (req, res) => {
  if (req.query && req.query.tick) return require('./_tick')(req, res);
  if (J.S.cors(req, res)) return;
  let user;
  try { user = await J.S.authUser(req); }
  catch (e) { return res.status(e.status || 401).json({ error: e.message || 'Please sign in' }); }
  const b = J.parse(req);
  const token = String(b.token || '');
  if (b.action === 'turn') {
    const tid = String(process.env.TURN_KEY_ID || '').trim(), ttok = String(process.env.TURN_KEY_API_TOKEN || '').trim();
    const stun = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
    const missing = [!tid && 'TURN_KEY_ID', !ttok && 'TURN_KEY_API_TOKEN'].filter(Boolean);
    if (missing.length) return res.json({ iceServers: stun, relay: false, missing: missing });
    try {
      const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(tid) + '/credentials/generate-ice-servers', { method: 'POST', headers: { Authorization: 'Bearer ' + ttok, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 3600 }) });
      const j = await r.json();
      let list = j && j.iceServers ? [].concat(j.iceServers) : [];
      list = list.map(function (s) { return Object.assign({}, s, { urls: [].concat(s.urls || []).filter(function (u) { return !/:53(\?|$)/.test(u); }) }); }).filter(function (s) { return s.urls.length; });
      if (!r.ok || !list.length) return res.json({ iceServers: stun, relay: false, error: 'Cloudflare answered ' + r.status });
      return res.json({ iceServers: list, relay: true });
    } catch (e) { return res.json({ iceServers: stun, relay: false, error: String((e && (e.code || e.message)) || e) }); }
  }
  if (b.action !== 'save' || token.length < 20 || token.length > 4096) return res.status(400).json({ error: 'Bad request' });
  try {
    await J.saveToken(user.uid, token);
    let valid = true; /* crheal: ask Google if this phone's registration is alive */
    try { await J.S.admin.messaging().send({ token: token, data: { t: 'check' } }, true); }
    catch (e) {
      const c = (e && e.code) || '';
      if (/not-registered|invalid-registration|invalid-argument/.test(c)) {
        valid = false;
        try { await J.fdb.doc('pushTokens/' + user.uid).update({ tokens: J.S.admin.firestore.FieldValue.arrayRemove(token) }); } catch (_) {}
      }
    }
    return res.json({ ok: true, valid: valid });
  }
  catch (e) { return res.status(500).json({ error: 'Server error' }); }
};
