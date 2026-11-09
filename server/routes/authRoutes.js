const express = require("express");
const router = express.Router();
const db = require("../config/db"); //Path to db.js pool connection
const bcrypt = require("bcryptjs");

// POST /api/auth/Register
router.post("/register", async (req, res) => {
  const { full_name, email, password, user_role } = req.body;

  // Validate required fields
  if (!full_name || !email || !password) {
    return res
      .status(400)
      .json({ message: "Please provide full name, email, and password" });
  }

  // Validate @cvsu.edu.ph email domain
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail.endsWith("@cvsu.edu.ph")) {
    return res
      .status(400)
      .json({ message: "Email must be a @cvsu.edu.ph email" });
  }

  try {
    // Check if user already exists
    const [existingUser] = await db.query(
      "SELECT user_id FROM user WHERE email = ?",
      [normalizedEmail],
    );
    if (existingUser.length > 0) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Hash the password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Determine user role based on email domain (Default: student)
    const role = user_role || "student";

    // Insert new user into the database
    const [result] = await db.query(
      "INSERT INTO user (full_name, email, password_hash, user_role) VALUES (?, ?, ?, ?)",
      [full_name.trim(), normalizedEmail, hashedPassword, role],
    );
    return res.status(201).json({
      message: "User registered successfully",
      userId: result.insertId,
    });
  } catch (error) {
    console.error("Registration Error:", error.message);
    return res.status(500).json({
      error:
        "An error occurred while registering the user. Please try again later.",
    });
  }
});
module.exports = router;
