const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: { type: String, required: true }, // snapshot of name
        quantity: { type: Number, required: true },
        price: { type: Number, required: true }, // snapshot of price at purchase
        image: { type: String },
      },
    ],
    subtotal: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalPrice: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    shippingAddress: { type: String, required: true },
    phone: { type: String, default: "" },

    paymentMethod: {
      type: String,
      enum: ["cod", "razorpay", "upi", "bank"],
      default: "cod",
    },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date },
    paymentReference: { type: String, default: "" }, // UPI/bank ref typed by customer
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },

    status: {
      type: String,
      default: "Pending",
      enum: ["Awaiting Payment", "Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"],
    },
    isDelivered: { type: Boolean, default: false },
    deliveredAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", orderSchema);
