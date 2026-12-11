const mongoose = require("mongoose");

/**
 * Single-document store configuration.
 * Everything a store owner can change from the Admin Panel > Settings page
 * lives here, so no code edits are needed to rebrand the store.
 */

const highlightSchema = new mongoose.Schema(
  {
    icon: { type: String, default: "⭐" },
    title: { type: String, default: "" },
    desc: { type: String, default: "" },
  },
  { _id: false },
);

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    emoji: { type: String, default: "🛒" },
  },
  { _id: false },
);

const settingsSchema = new mongoose.Schema(
  {
    // ---------- BRAND ----------
    store: {
      name: { type: String, default: "Harvest Door" },
      tagline: { type: String, default: "From Farm to Your Front Door" },
      description: {
        type: String,
        default:
          "From farm to your front door. Fresh, healthy groceries delivered with care.",
      },
      logo: { type: String, default: "/images/app_logo.png" }, // URL or data: URL
      favicon: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
      whatsapp: { type: String, default: "" },
      address: { type: String, default: "Serving local communities" },
      hours: { type: String, default: "7 AM – 10 PM" },
      deliveryInfo: { type: String, default: "Same-day delivery" },
      social: {
        facebook: { type: String, default: "" },
        instagram: { type: String, default: "" },
        twitter: { type: String, default: "" },
        youtube: { type: String, default: "" },
      },
    },

    // ---------- THEME ----------
    theme: {
      primary: { type: String, default: "#5e8741" }, // buttons, links, icons
      primaryDark: { type: String, default: "#466a2f" }, // hover states
      accent: { type: String, default: "#59ae3c" }, // call-to-action buttons
      gradientFrom: { type: String, default: "#5e8741" }, // hero/footer gradient
      gradientTo: { type: String, default: "#abd074" },
      background: { type: String, default: "#f7f7f7" },
      fontFamily: { type: String, default: "system-ui" },
      borderRadius: { type: String, default: "rounded" }, // sharp | rounded | pill
    },

    // ---------- HOMEPAGE CONTENT ----------
    hero: {
      title: { type: String, default: "Fresh Vegetables & Fruits right from Farmers" },
      subtitle: { type: String, default: "Harvest Door — From Farm to Your Front Door" },
      text: {
        type: String,
        default:
          "Bringing farm-fresh, handpicked produce straight to your doorstep — healthy, affordable, and delivered with care every day.",
      },
      buttonText: { type: String, default: "Shop Now" },
      image: { type: String, default: "/images/hero-img.png" },
    },
    offer: {
      enabled: { type: Boolean, default: true },
      title: { type: String, default: "Special Offer!" },
      text: { type: String, default: "Up to 50% OFF on selected fresh products" },
      buttonText: { type: String, default: "Shop Offers" },
    },
    announcement: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: "Free delivery on your first order!" },
    },
    highlights: {
      type: [highlightSchema],
      default: [
        { icon: "🥬", title: "Farm Fresh", desc: "Directly sourced from local farmers" },
        { icon: "🚚", title: "Fast Delivery", desc: "Same-day delivery at your doorstep" },
        { icon: "✅", title: "Quality Checked", desc: "Carefully inspected before delivery" },
        { icon: "💳", title: "Secure Payments", desc: "100% safe and secure transactions" },
      ],
    },
    categories: {
      type: [categorySchema],
      default: [
        { name: "Vegetables", emoji: "🥦" },
        { name: "Fruits", emoji: "🍎" },
        { name: "Dairy", emoji: "🥛" },
        { name: "Beverages", emoji: "🧃" },
        { name: "Bakery", emoji: "🍞" },
        { name: "Snacks", emoji: "🍿" },
      ],
    },
    loginImage: { type: String, default: "/images/login-img.png" },

    // ---------- CURRENCY ----------
    currency: {
      code: { type: String, default: "INR" },
      symbol: { type: String, default: "₹" },
    },

    // ---------- ORDER RULES ----------
    deliveryCharge: { type: Number, default: 40 },
    freeDeliveryAbove: { type: Number, default: 500 },
    tax: { type: Number, default: 0 },
    minOrderAmount: { type: Number, default: 0 },

    // ---------- PAYMENTS ----------
    payments: {
      cod: {
        enabled: { type: Boolean, default: true },
        label: { type: String, default: "Cash on Delivery" },
      },
      razorpay: {
        enabled: { type: Boolean, default: false },
        keyId: { type: String, default: "" },
        keySecret: { type: String, default: "", select: true }, // never sent publicly
      },
      upi: {
        enabled: { type: Boolean, default: false },
        upiId: { type: String, default: "" },
        payeeName: { type: String, default: "" },
        qrImage: { type: String, default: "" },
      },
      bank: {
        enabled: { type: Boolean, default: false },
        accountName: { type: String, default: "" },
        accountNumber: { type: String, default: "" },
        ifsc: { type: String, default: "" },
        bankName: { type: String, default: "" },
        instructions: {
          type: String,
          default: "Please use your Order ID as the payment reference.",
        },
      },
    },
  },
  { timestamps: true, minimize: false },
);

module.exports = mongoose.model("Settings", settingsSchema);
