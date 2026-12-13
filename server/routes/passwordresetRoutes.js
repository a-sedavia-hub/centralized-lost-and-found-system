const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const router = express.Router();
const db = require("../config/db");

const TOKEN_MINUTES = 15;
const CLIENT_URL = (
  process.env.CLIENT_URL ||
  process.env.CORS_ORIGIN || 
  "http://localhost:5173"
).replace(/\/$/, "");

const GENERIC_MESSAGE =
  "If that email is registered, a password reset link has been sent.";

// Only the SHA-256 hash of the token is stored, never the token itself.
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// Same rules as Register.jsx, enforced on the server too.
function passwordError(password) {
  if (typeof password !== "string" || password.length < 8)
    return "Password must be at least 8 characters.";
  if (Buffer.byteLength(password, "utf8") > 72)
    return "Password must not exceed 72 bytes.";
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter.";
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter.";
  if (!/\d/.test(password)) return "Include at least one number.";
  return "";
}

// We'll use Nodemailer
const nodemailer = require("nodemailer");

async function sendResetEmail(email, link) {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV] Password reset link for ${email}: ${link}`);
  }

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || "DREI Lost and Found <onboarding@resend.dev>",
        to: [email],
        subject: "Password Reset Request",
        html: `
          <p>We received a request to reset your password.</p>
          <p><a href="${link}">Click here to reset your password</a> (valid for ${TOKEN_MINUTES} minutes).</p>
          <p>If you didn't request this, you can safely ignore this email.</p>
          `,
      }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error: ${res.status} ${errText}`);
    }
    return;
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Password Reset Request",
    html: `
      <p>We received a request to reset your password.</p>
      <p><a href="${link}">Click here to reset your password</a> (valid for ${TOKEN_MINUTES} minutes).</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
      `,
    });
    return;
  }

  if (process.env.NODE_ENV === "production") {
    console.warn("[WARN] No email service configured. Password reset emails will not be sent.");
  }
}

// POST /api/auth/forgot-password   body: { email }
router.post("/forgot-password", async (req, res) => {
  const raw = req.body?.email;
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!email) {
    return res.status(400).json({ message: "Please provide your email" });
  }

  try {
    const [rows] = await db.query(
      "SELECT user_id FROM user WHERE email = ? AND user_status = 'Active'",
      [email],
    );

    if (rows.length > 0) {
      const userId = rows[0].user_id;
      const token = crypto.randomBytes(32).toString("hex");

      // Older unused links stop working as soon as a new one is requested.
      await db.query(
        "UPDATE password_reset SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
        [userId],
      );
      await db.query(
        `INSERT INTO password_reset (user_id, token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
        [userId, hashToken(token), TOKEN_MINUTES],
      );

      await sendResetEmail(
        email,
        `${CLIENT_URL}/reset-password?token=${token}`,
      );
    }

    // Same answer whether or not the email exists, so emails can't be enumerated.
    return res.status(200).json({ message: GENERIC_MESSAGE });
  } catch (err) {
    console.error("Forgot password error:", err.message);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again later." });
  }
});

// POST /api/auth/reset-password   body: { token, password }
router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body || {};

  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ message: "Invalid or expired reset link" });
  }
  const pwError = passwordError(password);
  if (pwError) return res.status(400).json({ message: pwError });

  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();

    // FOR UPDATE: two requests with the same token can't both succeed.
    const [rows] = await conn.query(
      `SELECT reset_id, user_id FROM password_reset
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
       FOR UPDATE`,
      [hashToken(token)],
    );

    if (rows.length === 0) {
      await conn.rollback();
      return res.status(400).json({ message: "Invalid or expired reset link" });
    }

    const { user_id } = rows[0];
    const passwordHash = await bcrypt.hash(password, 10);

    await conn.query("UPDATE user SET password_hash = ? WHERE user_id = ?", [
      passwordHash,
      user_id,
    ]);
    // Invalidate this token and any other unused ones for the user.
    await conn.query(
      "UPDATE password_reset SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
      [user_id],
    );

    await conn.commit();
    return res.status(200).json({ message: "Password has been reset" });
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (e) {
        console.error("Rollback failed:", e.message);
      }
    }
    console.error("Reset password error:", err.message);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again later." });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;