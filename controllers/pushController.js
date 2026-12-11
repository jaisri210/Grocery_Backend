const PushSubscription = require("../models/PushSubscription");
const { getVapidKeys, sendToSubscriptions, notifyAllCustomers } = require("../utils/push");

// GET /api/push/public-key
exports.getPublicKey = async (req, res) => {
  try {
    const { publicKey } = await getVapidKeys();
    res.json({ publicKey });
  } catch (error) {
    res.status(500).json({ message: "Push notifications unavailable", error: error.message });
  }
};

// POST /api/push/subscribe  { subscription, audience: "admin" | "customer" }
exports.subscribe = async (req, res) => {
  try {
    const { subscription } = req.body;
    const audience = req.body.audience === "admin" ? "admin" : "customer";
    if (audience === "admin" && req.user.role !== "admin")
      return res.status(403).json({ message: "Admin only" });
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth)
      return res.status(400).json({ message: "Invalid subscription" });

    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint, audience },
      {
        user: req.user._id,
        audience,
        endpoint: subscription.endpoint,
        keys: subscription.keys,
        userAgent: String(req.headers["user-agent"] || "").slice(0, 300),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    res.status(201).json({ message: "Notifications enabled" });
  } catch (error) {
    res.status(500).json({ message: "Subscribe failed", error: error.message });
  }
};

// POST /api/push/unsubscribe  { endpoint, audience }
exports.unsubscribe = async (req, res) => {
  const audience = req.body.audience === "admin" ? "admin" : "customer";
  await PushSubscription.deleteOne({ endpoint: req.body.endpoint, audience, user: req.user._id });
  res.json({ message: "Notifications disabled" });
};

// POST /api/push/test  { audience }  -> sends to the caller's own devices
exports.sendTest = async (req, res) => {
  try {
    const audience = req.body.audience === "admin" ? "admin" : "customer";
    const subs = await PushSubscription.find({ user: req.user._id, audience });
    if (!subs.length) return res.status(400).json({ message: "Turn on notifications on this device first" });
    const result = await sendToSubscriptions(subs, {
      title: "Notifications are working 🎉",
      body: "You'll get alerts here.",
      url: audience === "admin" ? "/admin/dashboard" : "/",
      tag: "test",
      sound: audience === "admin" ? "order" : "update",
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Test failed", error: error.message });
  }
};

// ADMIN: GET /api/push/stats
exports.getStats = async (req, res) => {
  const [customers, customerDevices, adminDevices] = await Promise.all([
    PushSubscription.distinct("user", { audience: "customer" }),
    PushSubscription.countDocuments({ audience: "customer" }),
    PushSubscription.countDocuments({ audience: "admin" }),
  ]);
  res.json({ customers: customers.length, customerDevices, adminDevices });
};

// ADMIN: POST /api/push/broadcast  { title, body, url }
exports.broadcast = async (req, res) => {
  try {
    const { title, body, url } = req.body;
    if (!title || !body) return res.status(400).json({ message: "Title and message are required" });
    const result = await notifyAllCustomers({
      title: String(title).slice(0, 100),
      body: String(body).slice(0, 300),
      url: url && String(url).startsWith("/") ? url : "/",
      tag: `broadcast-${Date.now()}`,
      sound: "update",
    });
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: "Broadcast failed", error: error.message });
  }
};
