const express = require("express");
const router = express.Router();

const {
  register,
  login,
  setupStatus,
  setupAdmin,
} = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.get("/setup-status", setupStatus);
router.post("/setup", setupAdmin);

module.exports = router;
