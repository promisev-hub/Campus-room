// POST /api/migrate-private   (admin only)  Body: { after: "<last uid or empty>", dry: true|false }
// Moves email / phone out of the PUBLIC users/{uid} document into userPrivate/{uid}.
const { db, admin, cors, authUser } = require("./_shared");
const J = require("./_jamb");
const SENS = ["email", "emailLower", "phone", "phoneKey", "dob"];
const PAGE = 200;
const digits = (p) => { const d = String(p || "").replace(/\D/g, ""); return d.length < 7 ? "" : d.slice(-10); };
function parse(req) { try { return typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {}); } catch (e) { return {}; } }

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    const u = await authUser(req);
    if (!J.isAdmin(u.uid)) return res.status(403).json({ error: "Admins only" });
    const b = parse(req); const after = String(b.after || "").slice(0, 128); const dry = !!b.dry;
    let q = db.collection("users").orderBy(admin.firestore.FieldPath.documentId()).limit(PAGE);
    if (after) q = q.startAfter(after);
    const snap = await q.get();
    const batch = db.batch(); let moved = 0;
    snap.docs.forEach((d) => {
      const x = d.data() || {};
      if (!SENS.some((k) => k in x)) return;
      moved++;
      if (dry) return;
      const priv = {};
      const mail = String(x.emailLower || x.email || "").trim().toLowerCase();
      if (mail) { priv.email = mail; priv.emailLower = mail; }
      if (x.phone != null && x.phone !== "") priv.phone = String(x.phone);
      const pk = String(x.phoneKey || "") || digits(x.phone);
      if (pk) priv.phoneKey = pk; if (x.dob) priv.dob = String(x.dob);
      if (Object.keys(priv).length) batch.set(db.collection("userPrivate").doc(d.id), priv, { merge: true });
      const FD = admin.firestore.FieldValue.delete();
      batch.update(d.ref, { email: FD, emailLower: FD, phone: FD, phoneKey: FD, dob: FD });
    });
    if (!dry && moved) await batch.commit();
    return res.json({ ok: true, scanned: snap.size, moved: moved, next: snap.size === PAGE ? snap.docs[snap.size - 1].id : null });
  } catch (e) {
    console.error("migrate-private:", e);
    return res.status(e.status || 500).json({ error: e.status ? e.message : "Server error" });
  }
};
