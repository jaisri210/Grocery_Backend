const mongoose = require("mongoose");

// Server-generated secrets (e.g. push notification keys). Never sent to browsers.
const appSecretSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("AppSecret", appSecretSchema);
