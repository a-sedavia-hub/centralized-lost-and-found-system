const express = require("express");
const router = express.Router();
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { isLoggedIn, isAdmin } = require("../middleware/authMiddleware");

// ---------- Upload Configuration ----------
const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}${path.extname(file.originalname)}`),
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

// ---------- Constants & Helpers ----------
const ITEM_TYPES = ["Lost", "Found"];
const ITEM_STATUSES = ["Unclaimed", "Claimed"];
const PUT_REQUIRED_FIELDS = [
  "item_name",
  "category",
  "item_type",
  "item_location",
  "item_status",
  "date_reported",
];

const ITEM_SELECT_COLUMNS = `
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
`;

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

function getOptionalStringFilter(param, label) {
  if (param === undefined) return { value: null };
  if (typeof param !== "string") {
    return { error: `${label} must be a valid text value` };
  }
  const trimmed = param.trim();
  if (!trimmed || trimmed.toLowerCase() === "all") {
    return { value: null };
  }
  return { value: trimmed };
}

function buildItemUpdates(body, isPut) {
  const source = body || {};
  const candidates = {
    item_name: source.item_name ?? source.name,
    category: source.category,
    item_type: source.item_type ?? source.type,
    item_location: source.item_location ?? source.location,
    item_description: source.item_description ?? source.detail,
    item_status: source.item_status ?? source.status,
    date_reported: source.date_reported ?? source.date,
  };

  const updates = {};
  for (const [col, val] of Object.entries(candidates)) {
    if (val !== undefined) updates[col] = val;
  }

  if (Object.keys(updates).length === 0) {
    return { error: "No editable fields provided" };
  }

  if (isPut) {
    const missing = PUT_REQUIRED_FIELDS.filter(
      (field) =>
        updates[field] === undefined || String(updates[field]).trim() === "",
    );
    if (missing.length > 0) {
      return {
        error: `Missing required fields for PUT: ${missing.join(", ")}`,
      };
    }
  }

  const requiredTextFields = [
    ["item_name", 100],
    ["category", 50],
    ["item_location", 150],
  ];

  for (const [field, maxLen] of requiredTextFields) {
    if (field in updates) {
      const trimmed = String(updates[field]).trim();
      if (!trimmed) return { error: `${field} cannot be empty` };
      if (trimmed.length > maxLen) {
        return { error: `${field} must not exceed ${maxLen} characters` };
      }
      updates[field] = trimmed;
    }
  }

  if ("item_type" in updates && !ITEM_TYPES.includes(updates.item_type)) {
    return { error: "item_type must be 'Lost' or 'Found'" };
  }

  if ("item_status" in updates) {
    const trimmedStatus = String(updates.item_status).trim();
    if (!ITEM_STATUSES.includes(trimmedStatus)) {
      return { error: "item_status must be 'Unclaimed' or 'Claimed'" };
    }
    updates.item_status = trimmedStatus;
  }

  if ("item_description" in updates) {
    updates.item_description =
      updates.item_description === null
        ? null
        : String(updates.item_description).trim() || null;
  }

  if ("date_reported" in updates) {
    const formattedDate = parseMySqlDate(updates.date_reported);
    if (!formattedDate) return { error: "Invalid date_reported format" };
    updates.date_reported = formattedDate;
  }

  return { updates };
}

// ---------- Routes ----------

// POST /api/items
router.post("/", isLoggedIn, upload.single("image"), async (req, res) => {
  try {
    const { item_name, category, item_description, item_type, item_location } =
      req.body;

    if (!item_name || !category || !item_type || !item_location) {
      return res.status(400).json({
        message:
          "item_name, category, item_type and item_location are required",
      });
    }

    if (!ITEM_TYPES.includes(item_type)) {
      return res
        .status(400)
        .json({ message: "item_type must be 'Lost' or 'Found'" });
    }

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const reporterId = req.session.user_id;

    const [result] = await db.query(
      `INSERT INTO item
        (item_name, category, item_description, item_type, image_url, item_location, reporter_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        item_name.trim(),
        category.trim(),
        item_description?.trim() || null,
        item_type,
        imageUrl,
        item_location.trim(),
        reporterId,
      ],
    );

    return res
      .status(201)
      .json({ message: "Item posted", item_id: result.insertId });
  } catch (err) {
    console.error("Error creating item:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

// GET /api/items
router.get("/", isLoggedIn, async (req, res) => {
  try {
    const { search, category, type, status } = req.query;
    const conditions = [];
    const values = [];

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

    const filters = [
      [getOptionalStringFilter(category, "Category"), "category = ?"],
      [getOptionalStringFilter(type ?? status, "Type"), "item_type = ?"],
    ];

    for (const [result, clause] of filters) {
      if (result.error) {
        return res
          .status(400)
          .json({ success: false, message: result.error });
      }
      if (result.value) {
        conditions.push(clause);
        values.push(result.value);
      }
    }

    // Default to 'Unclaimed' for feeds; pass ?item_status=all for full admin view
    const rawStatus =
      typeof req.query.item_status === "string"
        ? req.query.item_status.trim()
        : "Unclaimed";

    if (rawStatus && rawStatus.toLowerCase() !== "all") {
      conditions.push("item_status = ?");
      values.push(rawStatus);
    }

    let sql = `SELECT ${ITEM_SELECT_COLUMNS} FROM item`;
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }
    sql += " ORDER BY date_reported DESC";

    const [items] = await db.query(sql, values);

    return res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (err) {
    console.error("Error fetching items:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching items",
    });
  }
});

// PUT & PATCH /api/items/:id -> admin edits an item
async function handleUpdateItem(req, res) {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid item ID",
      });
    }

    const { updates, error } = buildItemUpdates(
      req.body,
      req.method === "PUT",
    );
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const [existing] = await db.query(
      "SELECT item_id FROM item WHERE item_id = ?",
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
      `SELECT ${ITEM_SELECT_COLUMNS} FROM item WHERE item_id = ?`,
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

router.put("/:id", isAdmin, handleUpdateItem);
router.patch("/:id", isAdmin, handleUpdateItem);

// DELETE /api/items/:id -> admin deletes an item (claims cascade via FK)
router.delete("/:id", isAdmin, async (req, res) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const [rows] = await db.query(
      "SELECT image_url FROM item WHERE item_id = ?",
      [itemId],
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    await db.query("DELETE FROM item WHERE item_id = ?", [itemId]);

    const image = rows[0].image_url;
    if (image && image.startsWith("/uploads/")) {
      await fs.promises
        .unlink(path.join(uploadDir, path.basename(image)))
        .catch(() => {});
    }

    return res.json({ message: "Item deleted successfully" });
  } catch (err) {
    console.error("Error deleting item:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;