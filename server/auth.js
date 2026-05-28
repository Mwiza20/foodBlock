const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { SiweMessage, generateNonce } = require("siwe");
const Nonce = require("./models/Nonce");

const JWT_SECRET = () => process.env.JWT_SECRET || "dev-secret";
const NONCE_TTL_MS = 5 * 60 * 1000;

// Three fixed demo credentials. Each maps to a role used for UI gating.
// Override via env in non-dev environments.
const CREDENTIALS = [
  {
    username: process.env.ADMIN_USERNAME || "admin",
    password: process.env.ADMIN_PASSWORD || "admin123",
    role: "admin",
    displayName: "Mwiza T. (Network admin)",
  },
  {
    username: process.env.DONOR_USERNAME || "donor",
    password: process.env.DONOR_PASSWORD || "donor123",
    role: "donor",
    displayName: "Mosi Bakery",
  },
  {
    username: process.env.CHARITY_USERNAME || "charity",
    password: process.env.CHARITY_PASSWORD || "charity123",
    role: "charity",
    displayName: "Cheshire Homes Society",
  },
];

function constantTimeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

function loginWithCredentials({ username, password }) {
  const cred = CREDENTIALS.find((c) => constantTimeEqual(c.username, username));
  if (!cred || !constantTimeEqual(cred.password, password)) {
    throw new Error("Invalid username or password");
  }
  const token = jwt.sign(
    { sub: cred.username, role: cred.role, displayName: cred.displayName },
    JWT_SECRET(),
    { expiresIn: "7d" }
  );
  return { token, role: cred.role, username: cred.username, displayName: cred.displayName };
}

async function issueNonce(address) {
  const addr = String(address).toLowerCase();
  const nonce = generateNonce();
  const expiresAt = new Date(Date.now() + NONCE_TTL_MS);
  await Nonce.findOneAndUpdate(
    { address: addr },
    { address: addr, nonce, expiresAt },
    { upsert: true, new: true }
  );
  return nonce;
}

async function verifySiwe({ message, signature }) {
  const siwe = new SiweMessage(message);
  const result = await siwe.verify({ signature });
  if (!result.success) throw new Error("SIWE verification failed");

  const addr = result.data.address.toLowerCase();
  const record = await Nonce.findOne({ address: addr });
  if (!record || record.nonce !== result.data.nonce) {
    throw new Error("Nonce mismatch or expired");
  }
  await Nonce.deleteOne({ _id: record._id });

  const token = jwt.sign({ sub: addr }, JWT_SECRET(), { expiresIn: "7d" });
  return { address: addr, token, chainId: result.data.chainId };
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing bearer token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET());
    req.user = {
      sub: payload.sub,
      role: payload.role || null,
      address: payload.role ? null : payload.sub,
      displayName: payload.displayName || null,
    };
    next();
  } catch (e) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden — role mismatch" });
    }
    next();
  };
}

module.exports = { issueNonce, verifySiwe, loginWithCredentials, requireAuth, requireRole };
