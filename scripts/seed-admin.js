require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../src/models/User");

(async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.");
    if (process.env.ADMIN_PASSWORD.length < 12) throw new Error("Use an admin password of at least 12 characters.");
    await mongoose.connect(process.env.MONGODB_URI);
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    const user = await User.findOneAndUpdate(
      { email }, { $set: { name: "Platform Administrator", email, password, role: "admin" } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    console.log(`Admin account ready: ${user.email}`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
