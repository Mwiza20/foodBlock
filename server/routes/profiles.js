const express = require("express");
const Profile = require("../models/Profile");
const { requireAuth } = require("../auth");

const router = express.Router();

router.get("/:address", async (req, res) => {
  const addr = String(req.params.address).toLowerCase();
  const p = await Profile.findOne({ address: addr });
  if (!p) return res.json({ address: addr, exists: false });
  res.json({ ...p.toObject(), exists: true });
});

router.put("/:address", requireAuth, async (req, res) => {
  const addr = String(req.params.address).toLowerCase();
  if (req.user.address !== addr) {
    return res.status(403).json({ error: "Can only edit your own profile" });
  }
  const allowed = [
    "role",
    "orgName",
    "contactName",
    "contactPhone",
    "contactEmail",
    "address1",
    "city",
    "blurb",
    "onboarded",
    "preferences",
  ];
  const patch = {};
  for (const k of allowed) if (k in (req.body || {})) patch[k] = req.body[k];
  const p = await Profile.findOneAndUpdate(
    { address: addr },
    { $set: { ...patch, address: addr } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(p);
});

module.exports = router;
