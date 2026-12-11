const express = require("express");
const router = express.Router();
const { uploadImage, getImage } = require("../controllers/uploadController");
const { protect, admin } = require("../middleware/authMiddleware");

router.post("/", protect, admin, uploadImage);
router.get("/:id", getImage);

module.exports = router;
