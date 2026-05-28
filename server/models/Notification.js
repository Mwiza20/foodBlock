const { Schema, model } = require("mongoose");

const NotificationSchema = new Schema(
  {
    recipient: { type: String, required: true, lowercase: true, index: true },
    kind: {
      type: String,
      enum: ["claim", "complete", "cancel", "dispute", "message", "system"],
      default: "system",
    },
    donationId: { type: Number, default: null },
    from: { type: String, default: "", lowercase: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = model("Notification", NotificationSchema);
