const express = require("express");
const Donation = require("../models/Donation");
const { requireAuth } = require("../auth");

const router = express.Router();

router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.donor) filter.donor = String(req.query.donor).toLowerCase();
  const list = await Donation.find(filter).sort({ donationId: -1 }).limit(200);
  res.json(list);
});

router.get("/:donationId", async (req, res) => {
  const id = Number(req.params.donationId);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "donationId must be a number" });
  const d = await Donation.findOne({ donationId: id });
  if (!d) return res.status(404).json({ error: "Not found" });
  res.json(d);
});

router.post("/", requireAuth, async (req, res) => {
  const { donationId, attestationHash, description, pickupInstructions, photos, coordinates, contactPhone, notes } =
    req.body || {};
  if (!Number.isFinite(Number(donationId))) {
    return res.status(400).json({ error: "donationId required" });
  }
  const doc = await Donation.findOneAndUpdate(
    { donationId: Number(donationId) },
    {
      $set: {
        donationId: Number(donationId),
        donor: req.user.address,
        attestationHash: attestationHash || "",
        description: description || "",
        pickupInstructions: pickupInstructions || "",
        photos: Array.isArray(photos) ? photos : [],
        coordinates: coordinates || { lat: null, lng: null },
        contactPhone: contactPhone || "",
        notes: notes || "",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json(doc);
});

module.exports = router;
