const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { isLoggedIn, isAdmin } = require("../middleware/authMiddleware");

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

// POST /api/items -> Fahad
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
// GET /api/items -> Gian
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
const ITEM_STATUSES = ["Unclaimed", "Claimed"];

// PUT /api/items/:id -> admin edits an item
router.put("/:id", isAdmin, async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const { item_name, category, item_description, item_type, item_location, item_status } =
      req.body;
    const name = typeof item_name === "string" ? item_name.trim() : "";
    const categoryName = typeof category === "string" ? category.trim() : "";
    const location = typeof item_location === "string" ? item_location.trim() : "";
    const description = typeof item_description === "string" ? item_description.trim() : "";

    if (!name || !categoryName || !location || !item_type) {
      return res.status(400).json({
        message: "item_name, category, item_type and item_location are required",
      });
    }
    if (name.length > 100 || categoryName.length > 50 || location.length > 150) {
      return res.status(400).json({ message: "One of the fields is too long" });
    }
    if (!["Lost", "Found"].includes(item_type)) {
      return res.status(400).json({ message: "item_type must be 'Lost' or 'Found'" });
    }
    if (item_status !== undefined && !ITEM_STATUSES.includes(item_status)) {
      return res
        .status(400)
        .json({ message: "item_status must be 'Unclaimed' or 'Claimed'" });
    }

    const [existing] = await db.query(
      "SELECT item_id, item_status FROM item WHERE item_id = ?",
      [itemId],
    );
    if (existing.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    await db.query(
      `UPDATE item
       SET item_name = ?, category = ?, item_description = ?, item_type = ?, item_location = ?, item_status = ?
       WHERE item_id = ?`,
      [
        name,
        categoryName,
        description || null,
        item_type,
        location,
        item_status ?? existing[0].item_status,
        itemId,
      ],
    );

    const [rows] = await db.query(
      `SELECT item_id, item_name, category, item_description, item_type, image_url,
              item_location, item_status, date_reported, reporter_id
       FROM item WHERE item_id = ?`,
      [itemId],
    );
    return res.json({ message: "Item updated successfully", item: rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/items/:id -> admin deletes an item (its claims are removed too: ON DELETE CASCADE)
router.delete("/:id", isAdmin, async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const [rows] = await db.query("SELECT image_url FROM item WHERE item_id = ?", [itemId]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    await db.query("DELETE FROM item WHERE item_id = ?", [itemId]);

    // Remove the uploaded photo too (only files that live inside the uploads folder)
    const image = rows[0].image_url;
    if (image && image.startsWith("/uploads/")) {
      await fs.promises.unlink(path.join(uploadDir, path.basename(image))).catch(() => {});
    }

    return res.json({ message: "Item deleted successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// PUT & PATCH /api/items/:id
router.put("/:id", isLoggedIn, handleUpdateItem);
router.patch("/:id", isLoggedIn, handleUpdateItem);

const ALLOWED_ITEM_TYPES = new Set(["Lost", "Found"]);
const ALLOWED_ITEM_STATUSES = new Set(["Unclaimed", "Claimed"]);

function normalizeItem(row) {
  return {
    ...row,
    id: row.item_id,
    name: row.item_name,
    detail: row.item_description ?? "",
    type: row.item_type,
    location: row.item_location,
    status: row.item_status,
    date: row.date_reported,
  };
}

function parseMySqlDate(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 19).replace("T", " ");
}

async function handleUpdateItem(req, res) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    const isPut = req.method === "PUT";
    const body = req.body || {};

    // Support both canonical item_* keys and short aliases
    const candidateMap = {
      item_name: body.item_name ?? body.name,
      category: body.category,
      item_type: body.item_type ?? body.type,
      item_location: body.item_location ?? body.location,
      item_description: body.item_description ?? body.detail,
      item_status: body.item_status ?? body.status,
      date_reported: body.date_reported ?? body.date,
    };

    const updates = {};
    for (const [col, val] of Object.entries(candidateMap)) {
      if (val !== undefined) {
        updates[col] = val;
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No editable fields provided",
      });
    }

    if (isPut) {
      const requiredForPut = [
        "item_name",
        "category",
        "item_type",
        "item_location",
        "item_status",
        "date_reported",
      ];
      const missing = requiredForPut.filter(
        (col) =>
          updates[col] === undefined || String(updates[col]).trim() === "",
      );
      if (missing.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Missing required fields for PUT: ${missing.join(", ")}`,
        });
      }
    }

    if ("item_name" in updates) {
      const trimmedName = String(updates.item_name).trim();
      if (!trimmedName) {
        return res.status(400).json({
          success: false,
          message: "item_name cannot be empty",
        });
      }
      updates.item_name = trimmedName;
    }

    if ("category" in updates) {
      const trimmedCategory = String(updates.category).trim();
      if (!trimmedCategory) {
        return res.status(400).json({
          success: false,
          message: "category cannot be empty",
        });
      }
      updates.category = trimmedCategory;
    }

    if ("item_type" in updates) {
      if (!ALLOWED_ITEM_TYPES.has(updates.item_type)) {
        return res.status(400).json({
          success: false,
          message: "item_type must be 'Lost' or 'Found'",
        });
      }
    }

    if ("item_location" in updates) {
      const trimmedLocation = String(updates.item_location).trim();
      if (!trimmedLocation) {
        return res.status(400).json({
          success: false,
          message: "item_location cannot be empty",
        });
      }
      updates.item_location = trimmedLocation;
    }

    if ("item_status" in updates) {
      const trimmedStatus = String(updates.item_status).trim();
      if (!ALLOWED_ITEM_STATUSES.has(trimmedStatus)) {
        return res.status(400).json({
          success: false,
          message: "item_status must be 'Unclaimed' or 'Claimed'",
        });
      }
      updates.item_status = trimmedStatus;
    }

    if ("item_description" in updates) {
      updates.item_description =
        updates.item_description === null
          ? null
          : String(updates.item_description).trim();
    }

    if ("date_reported" in updates) {
      const formattedDate = parseMySqlDate(updates.date_reported);
      if (!formattedDate) {
        return res.status(400).json({
          success: false,
          message: "Invalid date_reported format",
        });
      }
      updates.date_reported = formattedDate;
    }

    const [existing] = await db.query(
      `SELECT item_id FROM item WHERE item_id = ?`,
      [itemId],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    const columns = Object.keys(updates);
    const setClause = columns.map((col) => `${col} = ?`).join(", ");
    const params = [...columns.map((col) => updates[col]), itemId];

    await db.query(`UPDATE item SET ${setClause} WHERE item_id = ?`, params);

    const [updatedRows] = await db.query(
      `SELECT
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
      WHERE item_id = ?`,
      [itemId],
    );

    return res.status(200).json({
      success: true,
      item: normalizeItem(updatedRows[0]),
    });
  } catch (err) {
    console.error("Error updating item:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while updating item",
    });
  }
}

// DELETE /api/items/:id - Delete an item
router.delete("/:id", isAdmin, async (req, res) => {
  try {
   
    const item_id = Number(req.params.id);

    
    if (!Number.isSafeInteger(item_id) || item_id <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid item ID is required",
      });
    }

    
    const [items] = await db.query(
      "SELECT item_id FROM item WHERE item_id = ?",
      [item_id]
    );

    if (items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    
    // Related claims are automatically deleted because of ON DELETE CASCADE
    const [result] = await db.query(
      "DELETE FROM item WHERE item_id = ?",
      [item_id]
    );

    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Item and its related claims deleted successfully",
    });

  } catch (err) {
    console.error("Error deleting item:", err);
 
    return res.status(500).json({
      success: false,
      message: "Server error while deleting item",
    });
  }
});

module.exports = router;
