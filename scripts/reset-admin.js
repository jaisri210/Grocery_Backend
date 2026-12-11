/**
 * Reset (or create) an admin login.
 *
 *   npm run reset-admin                              -> asks the questions
 *   npm run reset-admin -- admin@shop.com NewPass123 "Store Owner"
 *   npm run reset-admin -- --list                    -> shows existing admin emails
 *
 * Needs MONGO_URL in the backend .env file (the same database the live site uses).
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("../models/User");

const ask = (rl, q) => new Promise((resolve) => rl.question(q, resolve));

(async () => {
  if (!process.env.MONGO_URL) {
    console.error("❌ MONGO_URL is missing. Create Grocery_Backend-master/.env (see .env.example).");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URL);
  const args = process.argv.slice(2);

  const admins = await User.find({ role: "admin" }).select("name email isBlocked");
  if (args[0] === "--list") {
    console.log(admins.length ? "Admin accounts:" : "No admin accounts found.");
    admins.forEach((a) => console.log(`  • ${a.email}  (${a.name})${a.isBlocked ? "  [BLOCKED]" : ""}`));
    process.exit(0);
  }

  let [email, password, name] = args;
  if (!email || !password) {
    if (admins.length) {
      console.log("Existing admin accounts:");
      admins.forEach((a) => console.log(`  • ${a.email}`));
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    email = email || (await ask(rl, "Admin email: "));
    password = password || (await ask(rl, "New password (min 6 chars): "));
    name = name || (await ask(rl, "Name (press Enter to keep/skip): "));
    rl.close();
  }

  email = String(email).trim().toLowerCase();
  if (!email || !password || password.length < 6) {
    console.error("❌ Email and a password of at least 6 characters are required.");
    process.exit(1);
  }

  const hashed = await bcrypt.hash(password, 10);
  let user = await User.findOne({ email });
  if (user) {
    user.password = hashed;
    user.role = "admin";
    user.isBlocked = false;
    if (name) user.name = name;
    await user.save();
    console.log(`✅ Password reset. ${email} is now an admin.`);
  } else {
    await User.create({ name: name || "Admin", email, password: hashed, role: "admin" });
    console.log(`✅ New admin created: ${email}`);
  }
  console.log("   Log in to the admin panel with this email and password.");
  process.exit(0);
})().catch((err) => {
  console.error("❌ Failed:", err.message);
  process.exit(1);
});
