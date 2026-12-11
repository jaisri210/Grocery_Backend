const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const signToken = (user, expiresIn = "7d") =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn,
  });

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password || "", user.password)))
      return res.status(400).json({ message: "Invalid email or password" });

    if (user.isBlocked)
      return res.status(403).json({ message: "Your account has been blocked" });

    res.status(200).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: "Login error", error: error.message });
  }
};

exports.register = async (req, res) => {
  try {
    const { name, password } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });

    if (await User.findOne({ email }))
      return res.status(400).json({ message: "User already exists" });

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      // role is never taken from the request: customers cannot make themselves admin
    });

    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: "Register error", error: error.message });
  }
};

// ---------- FIRST-RUN SETUP ----------
// When the database has no admin yet, the admin panel shows a "Create admin" screen.

exports.setupStatus = async (req, res) => {
  const adminCount = await User.countDocuments({ role: "admin" });
  res.json({ needsSetup: adminCount === 0 });
};

exports.setupAdmin = async (req, res) => {
  try {
    if ((await User.countDocuments({ role: "admin" })) > 0)
      return res
        .status(403)
        .json({ message: "An admin already exists. Use the admin login." });

    const { name, password } = req.body;
    const email = normalizeEmail(req.body.email);
    if (!name || !email || !password || password.length < 6)
      return res
        .status(400)
        .json({ message: "Name, email and a password of 6+ characters are required" });

    const hashed = await bcrypt.hash(password, 10);
    let user = await User.findOne({ email });
    if (user) {
      user.name = name;
      user.password = hashed;
      user.role = "admin";
      user.isBlocked = false;
      await user.save();
    } else {
      user = await User.create({ name, email, password: hashed, role: "admin" });
    }

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: signToken(user, "30d"),
    });
  } catch (error) {
    res.status(500).json({ message: "Setup failed", error: error.message });
  }
};
