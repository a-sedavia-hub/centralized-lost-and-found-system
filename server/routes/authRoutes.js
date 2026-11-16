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
<<<<<<< HEAD
    const allowedroles = ["Student", "Instructor/Faculty"];
=======
    const allowedRoles = ["Student", "Instructor/Faculty"];
>>>>>>> a44935a (Fixed frontend feature and added database queries)
    const role = allowedRoles.includes(user_role) ? user_role : "Student";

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

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res
      .status(400)
      .json({ message: "Please provide email and password" });
  }

  try {
    const [rows] = await db.query(
      "SELECT user_id, full_name, email, user_role, password_hash, user_status FROM user WHERE email = ?",
      [email.trim().toLowerCase()],
    );
    const user = rows[0];

    // Same message for unknown email and wrong password
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.user_status !== "Active") {
      return res.status(403).json({ message: "This account is inactive" });
    }

    // Store in session safely
    if (req.session) {
      req.session.user_id = user.user_id;
      req.session.user_role = user.user_role;
    }

    return res.json({
      message: "Login successful",
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        user_role: user.user_role,
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    return res.status(500).json({
      message: "An error occurred while logging in. Please try again later.",
    });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});
module.exports = router;
