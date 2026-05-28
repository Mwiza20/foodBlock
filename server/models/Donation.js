const { Schema, model } = require("mongoose");

const DonationSchema = new Schema(
  {
    donationId: { type: Number, required: true, unique: true, index: true },
    donor: { type: String, required: true, lowercase: true, index: true },
    attestationHash: { type: String, default: "" },
    description: { type: String, default: "" },
    pickupInstructions: { type: String, default: "" },
    photos: [{ type: String }],
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    contactPhone: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = model("Donation", DonationSchema);
