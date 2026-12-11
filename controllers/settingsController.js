const Settings = require("../models/Settings");

const SECRET_MASK = "••••••••";

// Always returns the single settings document (creates it with defaults on first use)
const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) settings = await Settings.create({});
  return settings;
};
exports.getOrCreateSettings = getOrCreateSettings;

// Remove anything customers must never see
const toPublic = (settings) => {
  const obj = settings.toObject();
  if (obj.payments?.razorpay) {
    delete obj.payments.razorpay.keySecret;
    // only advertise razorpay when it is actually usable
    obj.payments.razorpay.enabled =
      obj.payments.razorpay.enabled && !!obj.payments.razorpay.keyId;
  }
  return obj;
};

// PUBLIC: storefront branding, theme, content, enabled payment methods
exports.getSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json(toPublic(settings));
  } catch (error) {
    res.status(500).json({ message: "Failed to load settings" });
  }
};

// ADMIN: same as public, plus a masked hint that a Razorpay secret is saved
exports.getAdminSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const obj = settings.toObject();
    obj.payments.razorpay.keySecret = obj.payments.razorpay.keySecret
      ? SECRET_MASK
      : "";
    res.json(obj);
  } catch (error) {
    res.status(500).json({ message: "Failed to load settings" });
  }
};

// ADMIN: save settings
exports.updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const body = { ...req.body };
    delete body._id;
    delete body.__v;
    delete body.createdAt;
    delete body.updatedAt;

    // Keep the stored Razorpay secret if the admin did not type a new one
    const incomingSecret = body.payments?.razorpay?.keySecret;
    if (incomingSecret === undefined || incomingSecret === SECRET_MASK) {
      if (body.payments?.razorpay) {
        body.payments.razorpay.keySecret = settings.payments.razorpay.keySecret;
      }
    }

    settings.set(body);
    await settings.save();

    const obj = settings.toObject();
    obj.payments.razorpay.keySecret = obj.payments.razorpay.keySecret
      ? SECRET_MASK
      : "";
    res.json(obj);
  } catch (error) {
    res
      .status(400)
      .json({ message: "Failed to update settings", error: error.message });
  }
};
