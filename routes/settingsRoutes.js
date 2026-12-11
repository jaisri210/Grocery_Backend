const express = require("express");
const router = express.Router();

const {
  getSettings,
  getAdminSettings,
  updateSettings,
} = require("../controllers/settingsController");

const { protect, admin } = require("../middleware/authMiddleware");

router.get("/", getSettings);
router.get("/admin", protect, admin, getAdminSettings);
router.put("/", protect, admin, updateSettings);

module.exports = router;
