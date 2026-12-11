const express = require("express");
const router = express.Router();
const {
  loginUser,
  updateProfile,
  changePassword,
  getUserById,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
} = require("../controllers/userController");
const { protect, admin } = require("../middleware/authMiddleware");

router.post("/login", loginUser);

// own account
router.put("/profile", protect, updateProfile);
router.put("/profile/password", protect, changePassword);

// admin
router.get("/", protect, admin, getAllUsers);
router.get("/:id", protect, admin, getUserById);
router.put("/:id/toggle", protect, admin, toggleUserStatus);
router.delete("/:id", protect, admin, deleteUser);

module.exports = router;
