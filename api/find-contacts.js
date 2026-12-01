// POST /api/find-contacts   (Authorization: Bearer <Firebase ID token>)
// Body: { emails: ["a@b.com", ...], phones: ["8012345678", ...] }   (phones = last 10 digits)
// Finds CampusRoom users that match the caller's phone contacts, on the server, so other
// students' emails and phone numbers never have to be readable from the app.
// Returns ONLY public details: { users: [ { uid, name, username, photoURL, role, inst, e, p } ] }
const { db, cors, authUser } = require("./_shared");

const MAX_EACH = 200;            // emails (and phones) accepted per call
const HOURLY_CALLS = 6;          // searches per hour per account
const WINDOW_MS = 60 * 60 * 1000;
const CHUNK = 10;                // Firestore "in" queries take a few values at a time

function safeJson(s) { try { return JSON.parse(s); } catch (e) { return {}; } }

function cleanEmails(list) {
  const out = new Set();
  (Array.isArray(list) ? list : []).forEach((e) => {
    const v = String(e || "").trim().toLowerCase();
    if (v.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) out.add(v);
  });
  return [...out].slice(0, MAX_EACH);
}

function cleanPhones(list) {
  const out = new Set();
  (Array.isArray(list) ? list : []).forEach((p) => {
    const d = String(p || "").replace(/\D/g, "");
    if (d.length >= 7) out.add(d.slice(-10));
  });
  return [...out].filter((k) => k.length === 10).slice(0, MAX_EACH);
}

function chunks(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

async function allowCall(uid) {
  const ref = db.collection("rateLimits").doc("find-contacts_" + uid);
  const now = Date.now();
  return db.runTransaction(async (t) => {
    const s = await t.get(ref);
    const d = s.exists ? s.data() : {};
    const fresh = d.hourStart && now - d.hourStart < WINDOW_MS;
    const count = fresh ? (d.hourCount || 0) : 0;
    if (count >= HOURLY_CALLS) return false;
    t.set(ref, { hourStart: fresh ? d.hourStart : now, hourCount: count + 1 });
    return true;
  });
}

// one query per chunk of values, for one collection and one field
async function lookup(collection, field, values) {
  const docs = [];
  for (const part of chunks(values, CHUNK)) {
    const snap = await db.collection(collection).where(field, "in", part).get();
    snap.docs.forEach((d) => docs.push(d));
  }
  return docs;
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const { uid } = await authUser(req);
    const body = typeof req.body === "string" ? safeJson(req.body) : (req.body || {});
    const emails = cleanEmails(body.emails);
    const phones = cleanPhones(body.phones);
    if (!emails.length && !phones.length) return res.status(200).json({ users: [] });

    if (!(await allowCall(uid))) {
      return res.status(429).json({ error: "You've searched a lot. Try again in an hour." });
    }

    const emailSet = new Set(emails);
    const phoneSet = new Set(phones);
    const matches = new Map();   // uid -> { e, p }
    const pub = new Map();       // uid -> public profile data
    const note = (id, e, p) => {
      if (id === uid) return;
      const m = matches.get(id) || {};
      if (e) m.e = e;
      if (p) m.p = p;
      matches.set(id, m);
    };

    // today the keys sit on the public profile; later they move to userPrivate (same query shape)
    for (const col of ["users", "userPrivate"]) {
      if (emails.length) {
        (await lookup(col, "emailLower", emails)).forEach((d) => {
          const x = d.data() || {};
          note(d.id, String(x.emailLower || "").toLowerCase(), null);
          if (col === "users") pub.set(d.id, x);
        });
      }
      if (phones.length) {
        (await lookup(col, "phoneKey", phones)).forEach((d) => {
          const x = d.data() || {};
          note(d.id, null, String(x.phoneKey || ""));
          if (col === "users") pub.set(d.id, x);
        });
      }
    }
    // older profiles only have the full number saved as "0XXXXXXXXXX"
    if (phones.length) {
      const asSaved = phones.map((k) => "0" + k);
      (await lookup("users", "phone", asSaved)).forEach((d) => {
        const x = d.data() || {};
        const key = String(x.phone || "").replace(/\D/g, "").slice(-10);
        if (phoneSet.has(key)) note(d.id, null, key);
        pub.set(d.id, x);
      });
    }

    // older profiles: the address is saved in lower case in the "email" field
    if (emails.length) {
      (await lookup("users", "email", emails)).forEach((d) => {
        const x = d.data() || {};
        const e = String(x.email || "").trim().toLowerCase();
        if (emailSet.has(e)) note(d.id, e, null);
        pub.set(d.id, x);
      });
    }

    // fetch the public profile of anyone found only through userPrivate
    const missing = [...matches.keys()].filter((id) => !pub.has(id));
    for (const part of chunks(missing, 50)) {
      const snaps = await db.getAll(...part.map((id) => db.collection("users").doc(id)));
      snaps.forEach((s) => { if (s.exists) pub.set(s.id, s.data() || {}); });
    }

    const users = [];
    matches.forEach((m, id) => {
      const x = pub.get(id);
      if (!x) return;
      users.push({
        uid: id,
        name: x.name || "User",
        username: x.username || "",
        photoURL: x.photoURL || "",
        role: x.role || "",
        inst: x.inst || "",
        e: m.e && emailSet.has(m.e) ? m.e : "",
        p: m.p && phoneSet.has(m.p) ? m.p : ""
      });
    });

    return res.status(200).json({ users: users.slice(0, 400) });
  } catch (e) {
    console.error("find-contacts:", e);
    return res.status(e.status || 500).json({
      error: e.status ? e.message : "Couldn't search your contacts. Try again shortly."
    });
  }
};
