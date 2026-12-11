const express = require("express");
const router = express.Router();
const c = require("../controllers/pushController");
const { protect, admin } = require("../middleware/authMiddleware");

router.get("/public-key", c.getPublicKey);
router.post("/subscribe", protect, c.subscribe);
router.post("/unsubscribe", protect, c.unsubscribe);
router.post("/test", protect, c.sendTest);
router.get("/stats", protect, admin, c.getStats);
router.post("/broadcast", protect, admin, c.broadcast);

module.exports = router;
