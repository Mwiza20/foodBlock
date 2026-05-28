const { Schema, model } = require("mongoose");

const ProfileSchema = new Schema(
  {
    address: { type: String, required: true, unique: true, lowercase: true, index: true },
    role: { type: String, enum: ["donor", "charity", "admin", "guest"], default: "guest" },
    orgName: { type: String, default: "" },
    contactName: { type: String, default: "" },
    contactPhone: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    address1: { type: String, default: "" },
    city: { type: String, default: "Lusaka" },
    blurb: { type: String, default: "" },
    onboarded: { type: Boolean, default: false },
    preferences: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = model("Profile", ProfileSchema);
