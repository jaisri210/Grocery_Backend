const crypto = require("crypto");
const Razorpay = require("razorpay");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const User = require("../models/User");
const { getOrCreateSettings } = require("./settingsController");
const { notifyAdmins, notifyUser, safely } = require("../utils/push");

const METHOD_LABELS = { cod: "Cash on Delivery", razorpay: "Paid online", upi: "UPI", bank: "Bank transfer" };
const shortId = (order) => `#${String(order._id).slice(-8).toUpperCase()}`;
const fmt = (settings, n) => `${settings.currency?.symbol ?? ""}${Number(n).toFixed(2)}`;

const STATUS_MESSAGES = {
  Confirmed: "has been confirmed and is being prepared ✅",
  Shipped: "is on the way 🚚",
  Delivered: "has been delivered. Enjoy! 🎉",
  Cancelled: "has been cancelled. Contact us if you have questions.",
};

// Tell admins about a new (or newly paid) order
const alertAdminsNewOrder = (order, settings, customerName) =>
  safely(
    notifyAdmins({
      title: `🛒 New order ${fmt(settings, order.totalPrice)}`,
      body: `${customerName || "A customer"} · ${order.items.length} item(s) · ${METHOD_LABELS[order.paymentMethod] || order.paymentMethod}`,
      url: `/admin/orders/${order._id}`,
      tag: `order-${order._id}`,
      sound: "order", // louder chime + stays on screen
    }),
  );

const round2 = (n) => Math.round(n * 100) / 100;

// Price the user's cart on the server, using the store's settings.
const priceCart = async (userId, settings) => {
  const cart = await Cart.findOne({ user: userId }).populate("items.productId");
  const items = (cart?.items || [])
    .filter((i) => i.productId && i.quantity > 0)
    .map((i) => ({
      product: i.productId._id,
      name: i.productId.name,
      price: i.productId.price,
      image: i.productId.image,
      quantity: i.quantity,
    }));

  const subtotal = round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
  const deliveryCharge =
    settings.freeDeliveryAbove > 0 && subtotal >= settings.freeDeliveryAbove
      ? 0
      : settings.deliveryCharge || 0;
  const taxAmount = round2((subtotal * (settings.tax || 0)) / 100);
  const totalPrice = round2(subtotal + deliveryCharge + taxAmount);

  return { items, subtotal, deliveryCharge, taxAmount, totalPrice };
};

const razorpayClient = (settings) =>
  new Razorpay({
    key_id: settings.payments.razorpay.keyId,
    key_secret: settings.payments.razorpay.keySecret,
  });

// POST /api/orders   { shippingAddress, phone, paymentMethod, paymentReference }
exports.createOrder = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { shippingAddress, phone, paymentReference } = req.body;
    const paymentMethod = req.body.paymentMethod || "cod";

    const pay = settings.payments;
    const methodEnabled = {
      cod: pay.cod.enabled,
      upi: pay.upi.enabled,
      bank: pay.bank.enabled,
      razorpay:
        pay.razorpay.enabled && pay.razorpay.keyId && pay.razorpay.keySecret,
    };
    if (!methodEnabled[paymentMethod])
      return res.status(400).json({ message: "This payment method is not available" });

    if (!shippingAddress)
      return res.status(400).json({ message: "Shipping address is required" });

    const priced = await priceCart(req.user._id, settings);
    if (priced.items.length === 0)
      return res.status(400).json({ message: "Your cart is empty" });
    if (priced.subtotal < (settings.minOrderAmount || 0))
      return res.status(400).json({
        message: `Minimum order amount is ${settings.currency.symbol}${settings.minOrderAmount}`,
      });

    const order = new Order({
      user: req.user._id,
      ...priced,
      currency: settings.currency.code,
      shippingAddress,
      phone,
      paymentMethod,
      paymentReference: paymentReference || "",
      status: paymentMethod === "razorpay" ? "Awaiting Payment" : "Pending",
    });

    if (paymentMethod === "razorpay") {
      const rzOrder = await razorpayClient(settings).orders.create({
        amount: Math.round(priced.totalPrice * 100), // smallest currency unit
        currency: settings.currency.code || "INR",
        receipt: String(order._id),
      });
      order.razorpayOrderId = rzOrder.id;
      await order.save();

      // Cart is cleared only after the payment is verified
      return res.status(201).json({
        order,
        razorpay: {
          keyId: settings.payments.razorpay.keyId,
          orderId: rzOrder.id,
          amount: rzOrder.amount,
          currency: rzOrder.currency,
          storeName: settings.store.name,
        },
      });
    }

    await order.save();
    await Cart.findOneAndDelete({ user: req.user._id });
    alertAdminsNewOrder(order, settings, req.user.name);
    res.status(201).json({ order });
  } catch (error) {
    const msg = error?.error?.description || error.message;
    res.status(500).json({ message: "Order creation failed: " + msg });
  }
};

// POST /api/orders/:id/verify-payment  (Razorpay callback data)
exports.verifyPayment = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order || order.razorpayOrderId !== razorpay_order_id)
      return res.status(404).json({ message: "Order not found" });

    const expected = crypto
      .createHmac("sha256", settings.payments.razorpay.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (
      !razorpay_signature ||
      expected.length !== razorpay_signature.length ||
      !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpay_signature))
    )
      return res.status(400).json({ message: "Payment verification failed" });

    order.isPaid = true;
    order.paidAt = new Date();
    order.razorpayPaymentId = razorpay_payment_id;
    order.status = "Confirmed";
    await order.save();
    await Cart.findOneAndDelete({ user: req.user._id });

    alertAdminsNewOrder(order, settings, req.user.name);
    safely(
      notifyUser(order.user, {
        title: `Payment received for order ${shortId(order)}`,
        body: `We received ${fmt(settings, order.totalPrice)}. Thank you!`,
        url: "/orders",
        tag: `order-${order._id}`,
      }),
    );

    res.json({ order });
  } catch (error) {
    res.status(500).json({ message: "Verification error", error: error.message });
  }
};

exports.getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort("-createdAt");
  res.json(orders);
};

// ADMIN: PUT /api/orders/:id/status  { status, isPaid }
exports.updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const { status, isPaid } = req.body;
    const previousStatus = order.status;
    const wasPaid = order.isPaid;
    if (status) {
      order.status = status;
      if (status === "Delivered") {
        order.isDelivered = true;
        order.deliveredAt = new Date();
        // cash is collected on delivery
        if (order.paymentMethod === "cod" && !order.isPaid) {
          order.isPaid = true;
          order.paidAt = new Date();
        }
      } else {
        order.isDelivered = false;
      }
    }
    if (typeof isPaid === "boolean") {
      order.isPaid = isPaid;
      order.paidAt = isPaid ? order.paidAt || new Date() : undefined;
    }

    await order.save();

    // let the customer know
    const settings = await getOrCreateSettings();
    const storeName = settings.store?.name || "Our store";
    if (status && status !== previousStatus && STATUS_MESSAGES[status]) {
      safely(
        notifyUser(order.user, {
          title: `${storeName}: order ${status.toLowerCase()}`,
          body: `Your order ${shortId(order)} ${STATUS_MESSAGES[status]}`,
          url: "/orders",
          tag: `order-${order._id}`,
        }),
      );
    } else if (!wasPaid && order.isPaid && order.status !== "Delivered") {
      safely(
        notifyUser(order.user, {
          title: `${storeName}: payment confirmed`,
          body: `We received your payment of ${fmt(settings, order.totalPrice)} for order ${shortId(order)}.`,
          url: "/orders",
          tag: `order-${order._id}`,
        }),
      );
    }

    await order.populate("user", "name email");
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: "Update failed", error: error.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalUsers = await User.countDocuments({ role: { $ne: "admin" } });

    const revenueData = await Order.aggregate([
      { $match: { isPaid: true, status: { $ne: "Cancelled" } } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalPrice" } } },
    ]);
    const totalRevenue = revenueData[0]?.totalRevenue || 0;

    // Orders per weekday over the last 7 days
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const ordersByDay = await Order.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dayOfWeek: "$createdAt" }, orders: { $sum: 1 } } },
    ]);

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const chartData = days.map((day, i) => ({
      day,
      orders: ordersByDay.find((d) => d._id === i + 1)?.orders || 0,
    }));

    const recentOrders = await Order.find()
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      totalOrders,
      totalProducts,
      totalUsers,
      totalRevenue,
      recentOrders,
      chartData,
    });
  } catch (error) {
    res.status(500).json({ message: "Stats fetch failed", error: error.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "name email");
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  } catch (error) {
    res.status(404).json({ message: "Order not found" });
  }
};
