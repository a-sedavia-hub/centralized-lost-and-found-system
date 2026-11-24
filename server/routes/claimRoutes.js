const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { isLoggedIn } = require("../middleware/authMiddleware");

// POST /api/claims - Submit a claim with secret proof ~ Gian
router.post("/", isLoggedIn, async (req, res) => {
  try {
    // 1. Get item_id and proof_details from request body
    const { item_id, proof_details } = req.body;

    // 2. Validate item_id
    const parsedItemId =
      typeof item_id === "number" ||
      (typeof item_id === "string" && item_id.trim() !== "")
        ? Number(item_id)
        : NaN;
    if (!Number.isSafeInteger(parsedItemId) || parsedItemId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid item_id is required",
      });
    }

    // 3. Validate proof_details
    if (typeof proof_details !== "string" || !proof_details.trim()) {
      return res.status(400).json({
        success: false,
        message: "Proof details are required",
      });
    }

    const proof = proof_details.trim();

    if (proof.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Proof details must not exceed 5000 characters",
      });
    }

    // 4. Get claimant ID from the logged-in user's session
    const claimant_id = req.session.user_id;

    // 5. Check if the item exists and is unclaimed
    const [items] = await db.query(
      "SELECT item_id, item_status, item_type, reporter_id FROM item WHERE item_id = ?",
      [parsedItemId],
    );

    if (items.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    if (items[0].reporter_id === claimant_id) {
      return res.status(403).json({
        success: false,
        message: "You cannot claim your own reported item",
      });
    }

    if (items[0].item_status !== "Unclaimed") {
      return res.status(409).json({
        success: false,
        message: "This item has already been claimed",
      });
    }
    // Check if the user already has a pending claim for this item
    const [existingClaims] = await db.query(
      `SELECT claim_id
      FROM claim
      WHERE item_id = ?
      AND claimant_id = ?
      AND claim_status = 'Pending'
      LIMIT 1`,
      [parsedItemId, claimant_id],
    );

    if (existingClaims.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You already have a pending claim for this item",
      });
    }
    // 6. Insert the claim into the database
    const [result] = await db.query(
      `INSERT INTO claim
        (claimant_id, item_id, proof_details)
       VALUES (?, ?, ?)`,
      [claimant_id, parsedItemId, proof],
    );

    // 7. Return successful response
    return res.status(201).json({
      success: true,
      message: "Claim submitted successfully. Waiting for admin approval.",
      claim_id: result.insertId,
    });
  } catch (err) {
    console.error("Error submitting claim:", err);

    return res.status(500).json({
      success: false,
      message: "Server error while submitting claim",
    });
  }
});

module.exports = router;
