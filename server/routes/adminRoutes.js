const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const db = require("../config/db");
const { isLoggedIn, isAdmin } = require("../middleware/authMiddleware");

// Every /api/admin route requires a logged-in Admin.
// (Week 4 B3 enforces this too; having it here means these routes are never open.)
router.use(isLoggedIn, isAdmin);

const CLAIM_STATUSES = ["Pending", "Approved", "Rejected"];

// GET /api/admin/claims            -> all claims, newest first
// GET /api/admin/claims?status=Pending -> only one status
router.get("/claims", async (req, res) => {
  try {
    const { status } = req.query;
    const values = [];
    let where = "";

    if (status !== undefined && status !== "") {
      if (typeof status !== "string" || !CLAIM_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "status must be Pending, Approved or Rejected",
        });
      }
      where = "WHERE c.claim_status = ?";
      values.push(status);
    }

    const [claims] = await db.query(
      `SELECT
         c.claim_id,
         c.item_id,
         c.claimant_id,
         c.proof_details,
         c.claim_status,
         c.date_filed,
         i.item_name,
         i.category,
         i.item_type,
         i.image_url,
         i.item_location,
         i.item_status,
         i.reporter_id,
         reporter.full_name AS reporter_name,
         claimant.full_name AS claimant_name,
         claimant.email AS claimant_email
       FROM claim c
       JOIN item i ON i.item_id = c.item_id
       JOIN user claimant ON claimant.user_id = c.claimant_id
       JOIN user reporter ON reporter.user_id = i.reporter_id
       ${where}
       ORDER BY c.date_filed DESC`,
      values,
    );

    res.status(200).json({ success: true, count: claims.length, claims });
  } catch (err) {
    console.error("Error fetching claims:", err);
    res
      .status(500)
      .json({ success: false, message: "Server error while fetching claims" });
  }
});

// Shared logic for approve / reject. Runs in one transaction so the claim and
// the item can never end up out of sync (e.g. claim Approved but item Unclaimed).
async function decideClaim(req, res, decision) {
  const claimId = Number(req.params.id);
  if (!Number.isInteger(claimId) || claimId < 1) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid claim id" });
  }

  const approving = decision === "Approved";
  let conn;

  try {
    // Find which item this claim belongs to (no lock yet).
    const [found] = await db.query(
      "SELECT item_id FROM claim WHERE claim_id = ?",
      [claimId],
    );
    if (found.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Claim not found" });
    }
    const itemId = found[0].item_id;

    conn = await db.getConnection();
    await conn.beginTransaction();

    // Always lock the ITEM first, then the claim. Two admins acting on
    // different claims of the same item are then handled one after the other
    // instead of deadlocking.
    const [items] = await conn.query(
      "SELECT item_status FROM item WHERE item_id = ? FOR UPDATE",
      [itemId],
    );
    const [claims] = await conn.query(
      "SELECT claim_status FROM claim WHERE claim_id = ? FOR UPDATE",
      [claimId],
    );

    if (items.length === 0 || claims.length === 0) {
      await conn.rollback();
      return res
        .status(404)
        .json({ success: false, message: "Claim not found" });
    }

    if (claims[0].claim_status !== "Pending") {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: `This claim was already ${claims[0].claim_status.toLowerCase()}`,
      });
    }

    if (approving && items[0].item_status === "Claimed") {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        message: "This item has already been claimed",
      });
    }

    await conn.query("UPDATE claim SET claim_status = ? WHERE claim_id = ?", [
      decision,
      claimId,
    ]);

    let autoRejected = 0;
    if (approving) {
      await conn.query(
        "UPDATE item SET item_status = 'Claimed' WHERE item_id = ?",
        [itemId],
      );

      // Fetch the approved claimant and item name for the notification message
      const [[approvedClaim]] = await conn.query(
        `SELECT c.claimant_id, i.item_name
         FROM claim c
         JOIN item i ON i.item_id = c.item_id
         WHERE c.claim_id = ?`,
        [claimId],
      );

      // Find other pending claims on this item before rejecting them
      const [otherPendingClaims] = await conn.query(
        `SELECT claim_id, claimant_id
         FROM claim
         WHERE item_id = ? AND claim_id <> ? AND claim_status = 'Pending'`,
        [itemId, claimId],
      );

      // The item now has an owner, so other pending claims on it can't be approved.
      const [other] = await conn.query(
        `UPDATE claim SET claim_status = 'Rejected'
         WHERE item_id = ? AND claim_id <> ? AND claim_status = 'Pending'`,
        [itemId, claimId],
      );
      autoRejected = other.affectedRows;

      if (approvedClaim) {
        const approveMessage = `Your claim request for "${approvedClaim.item_name}" has been approved by an admin. Please, go to the admin office for claiming the item.`;
        await conn.query(
          `INSERT INTO notification (user_id, notification_message, is_read)
           VALUES (?, ?, FALSE)`,
          [approvedClaim.claimant_id, approveMessage],
        );

        // Optional: notify other pending claimants that the item was claimed
        for (const otherClaim of otherPendingClaims) {
          const closedMessage = `Your claim request for "${approvedClaim.item_name}" was not selected because another claim for the item was approved.`;
          await conn.query(
            `INSERT INTO notification (user_id, notification_message, is_read)
             VALUES (?, ?, FALSE)`,
            [otherClaim.claimant_id, closedMessage],
          );
        }
      }
    } else {
      // Manual rejection of this specific claim
      const [[rejectedClaim]] = await conn.query(
        `SELECT c.claimant_id, i.item_name
         FROM claim c
         JOIN item i ON i.item_id = c.item_id
         WHERE c.claim_id = ?`,
        [claimId],
      );

      if (rejectedClaim) {
        const rejectMessage = `Your claim request for "${rejectedClaim.item_name}" was rejected by an admin.`;
        await conn.query(
          `INSERT INTO notification (user_id, notification_message, is_read)
           VALUES (?, ?, FALSE)`,
          [rejectedClaim.claimant_id, rejectMessage],
        );
      }
    }

    await conn.commit();

    return res.status(200).json({
      success: true,
      message: `Claim ${decision.toLowerCase()}`,
      claim_id: claimId,
      item_id: itemId,
      claim_status: decision,
      ...(approving && {
        item_status: "Claimed",
        other_claims_rejected: autoRejected,
      }),
    });
  } catch (err) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        console.error("Rollback failed:", rollbackErr);
      }
    }
    console.error(`Error processing claim ${decision}:`, err);
    return res
      .status(500)
      .json({ success: false, message: "Server error while updating claim" });
  } finally {
    if (conn) conn.release();
  }
}

// POST /api/admin/claims/:id/approve
router.post("/claims/:id/approve", (req, res) =>
  decideClaim(req, res, "Approved"),
);

// POST /api/admin/claims/:id/reject
router.post("/claims/:id/reject", (req, res) =>
  decideClaim(req, res, "Rejected"),
);

// PATCH or PUT /api/admin/claims/:id   body: { "claim_status": "Approved" | "Rejected" }
// Same transaction as the approve/reject routes above.
const claimDecision = (req, res) => {
  const status = req.body?.claim_status;
  if (status !== "Approved" && status !== "Rejected") {
    return res.status(400).json({
      success: false,
      message: "claim_status must be 'Approved' or 'Rejected'",
    });
  }
  return decideClaim(req, res, status);
};
router.patch("/claims/:id", claimDecision);
router.put("/claims/:id", claimDecision);

// ---------- Items: edit and delete (Admin) ----------
const uploadDir = path.join(__dirname, "..", "uploads");

const TEXT_FIELDS = {
  item_name: { max: 100, required: true },
  category: { max: 50, required: true },
  item_location: { max: 150, required: true },
  item_description: { max: 65535, required: false },
};
const ENUM_FIELDS = {
  item_type: ["Lost", "Found"],
  item_status: ["Unclaimed", "Claimed"],
};

// PATCH or PUT /api/admin/items/:id  - send only the fields to change
const editItem = async (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ success: false, message: "Invalid item id" });
  }

  const body = req.body || {};
  const sets = [];
  const values = [];

  for (const [field, rule] of Object.entries(TEXT_FIELDS)) {
    if (body[field] === undefined) continue;
    if (typeof body[field] !== "string") {
      return res
        .status(400)
        .json({ success: false, message: `${field} must be text` });
    }
    const value = body[field].trim();
    if (rule.required && !value) {
      return res
        .status(400)
        .json({ success: false, message: `${field} cannot be empty` });
    }
    if (value.length > rule.max) {
      return res.status(400).json({
        success: false,
        message: `${field} must not exceed ${rule.max} characters`,
      });
    }
    sets.push(`${field} = ?`);
    values.push(value === "" ? null : value);
  }

  for (const [field, allowed] of Object.entries(ENUM_FIELDS)) {
    if (body[field] === undefined) continue;
    if (!allowed.includes(body[field])) {
      return res.status(400).json({
        success: false,
        message: `${field} must be one of: ${allowed.join(", ")}`,
      });
    }
    sets.push(`${field} = ?`);
    values.push(body[field]);
  }

  if (sets.length === 0) {
    return res
      .status(400)
      .json({ success: false, message: "No valid fields to update" });
  }

  try {
    const [found] = await db.query("SELECT item_id FROM item WHERE item_id = ?", [
      itemId,
    ]);
    if (found.length === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    await db.query(`UPDATE item SET ${sets.join(", ")} WHERE item_id = ?`, [
      ...values,
      itemId,
    ]);
    const [updated] = await db.query("SELECT * FROM item WHERE item_id = ?", [
      itemId,
    ]);
    res.status(200).json({ success: true, message: "Item updated", item: updated[0] });
  } catch (err) {
    console.error("Error updating item:", err);
    res.status(500).json({ success: false, message: "Server error while updating item" });
  }
};
router.patch("/items/:id", editItem);
router.put("/items/:id", editItem);

// DELETE /api/admin/items/:id  - also removes the photo and the item's claims
router.delete("/items/:id", async (req, res) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId < 1) {
    return res.status(400).json({ success: false, message: "Invalid item id" });
  }

  try {
    const [found] = await db.query(
      "SELECT image_url FROM item WHERE item_id = ?",
      [itemId],
    );
    if (found.length === 0) {
      return res.status(404).json({ success: false, message: "Item not found" });
    }

    // Claims on this item are removed by the ON DELETE CASCADE foreign key.
    await db.query("DELETE FROM item WHERE item_id = ?", [itemId]);

    // Remove the photo afterwards; basename() stops any path trickery.
    if (found[0].image_url) {
      const file = path.join(uploadDir, path.basename(found[0].image_url));
      fs.unlink(file, (err) => {
        if (err && err.code !== "ENOENT") console.error("Photo delete failed:", err.message);
      });
    }

    res.status(200).json({ success: true, message: "Item deleted", item_id: itemId });
  } catch (err) {
    console.error("Error deleting item:", err);
    res.status(500).json({ success: false, message: "Server error while deleting item" });
  }
});

module.exports = router;