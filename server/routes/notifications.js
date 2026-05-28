const express = require("express");
const Notification = require("../models/Notification");
const { requireAuth } = require("../auth");

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const list = await Notification.find({ recipient: req.user.address })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(list);
});

router.post("/", requireAuth, async (req, res) => {
  const { recipient, kind, donationId, title, body } = req.body || {};
  if (!recipient || !title) return res.status(400).json({ error: "recipient and title required" });
  const n = await Notification.create({
    recipient: String(recipient).toLowerCase(),
    from: req.user.address,
    kind: kind || "message",
    donationId: Number.isFinite(Number(donationId)) ? Number(donationId) : null,
    title,
    body: body || "",
  });
  res.json(n);
});

router.post("/:id/read", requireAuth, async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.address },
    { $set: { read: true } },
    { new: true }
  );
  if (!n) return res.status(404).json({ error: "Not found" });
  res.json(n);
});

router.get("/unread-count", requireAuth, async (req, res) => {
  const count = await Notification.countDocuments({ recipient: req.user.address, read: false });
  res.json({ count });
});

module.exports = router;
