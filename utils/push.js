const webpush = require("web-push");
const AppSecret = require("../models/AppSecret");
const PushSubscription = require("../models/PushSubscription");
const User = require("../models/User");

let vapidPromise = null;

/**
 * VAPID keys identify this server to browser push services.
 * Uses VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY env vars if set, otherwise
 * generates a pair once and stores it in the database (no setup needed).
 */
const getVapidKeys = () => {
  if (!vapidPromise) {
    vapidPromise = (async () => {
      let keys;
      if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
        keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
      } else {
        const stored = await AppSecret.findOne({ key: "vapid" });
        if (stored) keys = stored.value;
        else {
          keys = webpush.generateVAPIDKeys();
          try {
            await AppSecret.create({ key: "vapid", value: keys });
          } catch {
            // another server instance created it first: use theirs
            keys = (await AppSecret.findOne({ key: "vapid" })).value;
          }
        }
      }
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || "mailto:admin@example.com",
        keys.publicKey,
        keys.privateKey,
      );
      return keys;
    })().catch((err) => {
      vapidPromise = null;
      throw err;
    });
  }
  return vapidPromise;
};

// payload: { title, body, url, tag }
const sendToSubscriptions = async (subs, payload) => {
  if (!subs.length) return { sent: 0, failed: 0 };
  await getVapidKeys();
  const data = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, data, { TTL: 60 * 60 * 24 });
        sent++;
      } catch (err) {
        failed++;
        // subscription expired or was revoked by the user: forget it
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        } else {
          console.error("Push failed:", err.statusCode, err.body || err.message);
        }
      }
    }),
  );
  return { sent, failed };
};

const notifyUser = async (userId, payload) =>
  sendToSubscriptions(await PushSubscription.find({ user: userId, audience: "customer" }), payload);

const notifyAdmins = async (payload) => {
  const admins = await User.find({ role: "admin", isBlocked: { $ne: true } }).select("_id");
  const subs = await PushSubscription.find({ audience: "admin", user: { $in: admins.map((a) => a._id) } });
  return sendToSubscriptions(subs, payload);
};

const notifyAllCustomers = async (payload) =>
  sendToSubscriptions(await PushSubscription.find({ audience: "customer" }), payload);

// Fire-and-forget wrapper: a notification failure must never break an order
const safely = (promise) =>
  Promise.resolve(promise).catch((err) => console.error("Notification error:", err.message));

module.exports = { getVapidKeys, sendToSubscriptions, notifyUser, notifyAdmins, notifyAllCustomers, safely };
