const mongoose = require("mongoose");

// One browser/device that agreed to receive notifications
const pushSubscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // "admin" = subscribed from the admin panel, "customer" = from the storefront
    audience: { type: String, enum: ["admin", "customer"], required: true },
    endpoint: { type: String, required: true },
    keys: {
      p256dh: { type: String, required: true },
      auth: { type: String, required: true },
    },
    userAgent: { type: String, default: "" },
  },
  { timestamps: true },
);

pushSubscriptionSchema.index({ endpoint: 1, audience: 1 }, { unique: true });

module.exports = mongoose.model("PushSubscription", pushSubscriptionSchema);
