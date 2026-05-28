const { Schema, model } = require("mongoose");

const NonceSchema = new Schema(
  {
    address: { type: String, required: true, lowercase: true, index: true },
    nonce: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

module.exports = model("Nonce", NonceSchema);
