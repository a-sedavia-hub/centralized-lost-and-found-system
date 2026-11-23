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
router.get("/", isLoggedIn, async (req, res) => {
  try {
    // Get search, category, and type (or status fallback) from URL query parameters
    const { search, category, type, status } = req.query;
    const itemTypeParam = type ?? status;

    // Prepare dynamic SQL conditions and values
    const conditions = [];
    const values = [];

    // Search items by name
    if (search !== undefined) {
      if (typeof search !== "string") {
        return res.status(400).json({
          success: false,
          message: "Search must be a valid text value",
        });
      }

      const searchTerm = search.trim();

      if (searchTerm) {
        conditions.push("item_name LIKE ?");
        values.push(`%${searchTerm}%`);
      }
    }

    // Filter items by category
    if (category !== undefined) {
      if (typeof category !== "string") {
        return res.status(400).json({
          success: false,
          message: "Category must be a valid text value",
        });
      }

      const categoryFilter = category.trim();

      if (categoryFilter && categoryFilter.toLowerCase() !== "all") {
        conditions.push("category = ?");
        values.push(categoryFilter);
      }
    }

    if (itemTypeParam !== undefined) {
      if (typeof itemTypeParam !== "string") {
        return res.status(400).json({
          success: false,
          message: "Type must be a valid text value",
        });
      }

      const typeFilter = itemTypeParam.trim();

      if (typeFilter && typeFilter.toLowerCase() !== "all") {
        conditions.push("item_type = ?");
        values.push(typeFilter);
      }
    }

    let sql = `
      SELECT
        item_id,
        item_name,
        category,
        item_description,
        item_type,
        image_url,
        item_location,
        item_status,
        date_reported,
        reporter_id
      FROM item
    `;

    // Add WHERE only when filters are provided
    if (conditions.length > 0) {
      sql += " WHERE " + conditions.join(" AND ");
    }

    // Show newest reported items first
    sql += " ORDER BY date_reported DESC";

    // Execute the query
    const [items] = await db.query(sql, values);

    // Return the results
    res.status(200).json({
      success: true,
      count: items.length,
      items: items,
    });
  } catch (err) {
    console.error("Error fetching items:", err);

    res.status(500).json({
      success: false,
      message: "Server error while fetching items",
    });
  }
});

module.exports = router;
