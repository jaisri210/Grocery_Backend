const mongoose = require("mongoose");

// Images uploaded from the admin panel (logo, hero, product photos, UPI QR...).
// Stored in MongoDB so they survive server restarts / redeploys.
const uploadSchema = new mongoose.Schema(
  {
    filename: { type: String, default: "image" },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Upload", uploadSchema);
