// Shared helpers for the email-code endpoints (files starting with "_" are not exposed as routes by Vercel).
const admin = require("firebase-admin");
const crypto = require("crypto");

const SA = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || "{}");
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(SA) });

const db = admin.firestore();
const SECRET = process.env.CODE_SECRET || SA.private_key || "change-me";

const hash = (uid, code) => crypto.createHmac("sha256", SECRET).update(uid + ":" + code).digest("hex");

/* crsec */
const ORIGINS = (process.env.ALLOWED_ORIGINS || "https://campusroom-delta.vercel.app,https://promisev-hub.github.io").split(",").map(s => s.trim()).filter(Boolean);
function originOk(req) {
  const o = req.headers.origin; if (!o) return true;
  if (ORIGINS.indexOf(o) > -1) return true;
  try { return new URL(o).host === String(req.headers.host || ""); } catch (_) { return false; }
}
// true = this person has used up their allowance (kept in Firestore, so it survives server restarts)
async function rateHit(uid, bucket, max, windowMs) {
  const ref = db.collection("rateLimits").doc(bucket + "_" + uid + "_" + Math.floor(Date.now() / windowMs));
  return db.runTransaction(async (t) => {
    const s = await t.get(ref); const n = s.exists ? (s.data().n || 0) : 0;
    if (n >= max) return true;
    t.set(ref, { n: n + 1, uid: uid, exp: Date.now() + windowMs * 2 });
    return false;
  });
}
function cors(req, res) {
  if (!originOk(req)) { res.status(403).json({ error: "Not allowed" }); return true; }
  if (req.headers.origin) { res.setHeader("Access-Control-Allow-Origin", req.headers.origin); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") { res.status(204).end(); return true; }
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return true; }
  return false;
}

// The caller must be signed in: we only ever send a code to the email on THEIR account.
async function authUser(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  if (!m) { const e = new Error("Please sign in again."); e.status = 401; throw e; }
  try { return await admin.auth().verifyIdToken(m[1]); }
  catch (_) { const e = new Error("Your session expired. Sign in again."); e.status = 401; throw e; }
}

module.exports = { admin, db, hash, cors, authUser, crypto, rateHit, originOk };
