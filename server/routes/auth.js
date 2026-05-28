const express = require("express");
const { issueNonce, verifySiwe, loginWithCredentials, requireAuth } = require("../auth");

const router = express.Router();

router.post("/login", (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) return res.status(400).json({ error: "username and password required" });
    const result = loginWithCredentials({ username, password });
    res.json(result);
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

router.post("/nonce", async (req, res) => {
  try {
    const { address } = req.body || {};
    if (!address) return res.status(400).json({ error: "address required" });
    const nonce = await issueNonce(address);
    res.json({ nonce });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/verify", async (req, res) => {
  try {
    const { message, signature } = req.body || {};
    if (!message || !signature) {
      return res.status(400).json({ error: "message and signature required" });
    }
    const result = await verifySiwe({ message, signature });
    res.json(result);
  } catch (e) {
    res.status(401).json({ error: e.message });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({
    sub: req.user.sub,
    role: req.user.role,
    address: req.user.address,
    displayName: req.user.displayName,
  });
});

module.exports = router;
