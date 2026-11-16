const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { isLoggedIn } = require("../middleware/authMiddleware");

const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Multer Setup - Configure storage for uploaded photos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate a unique filename using timestamp and original extension
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit file size to 5MB
});

//POST /api/items -> Fahad
router.post("/", isLoggedIn, upload.single("image"), async (req, res) => {
  try {
    const { item_name, category, item_description, item_type, item_location } =
      req.body;

    // item_name, category, item_type and item_location are NOT NULL in the table
    if (!item_name || !category || !item_type || !item_location) {
      return res.status(400).json({
        message:
          "item_name, category, item_type and item_location are required",
      });
    }

    if (!["Lost", "Found"].includes(item_type)) {
      return res
        .status(400)
        .json({ message: "item_type must be 'Lost' or 'Found'" });
    }

    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    const reporter_id = req.session.user_id;

    const [result] = await db.query(
      `INSERT INTO item
        (item_name, category, item_description, item_type, image_url, item_location, reporter_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        item_name,
        category,
        item_description || null,
        item_type,
        image_url,
        item_location,
        reporter_id,
      ],
    );

    res.status(201).json({ message: "Item posted", item_id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});
//GET /api/items -> Gian
module.exports = router;
