const express = require("express");
const router = express.Router();

const {
  createOrder,
  verifyPayment,
  getMyOrders,
  getDashboardStats,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} = require("../controllers/orderController");

const { protect, admin } = require("../middleware/authMiddleware");

// customer
router.post("/", protect, createOrder);
router.post("/:id/verify-payment", protect, verifyPayment);
router.get("/myorders", protect, getMyOrders);

// admin
router.get("/stats", protect, admin, getDashboardStats);
router.get("/", protect, admin, getAllOrders);
router.get("/:id", protect, admin, getOrderById);
router.put("/:id/status", protect, admin, updateOrderStatus);

module.exports = router;
