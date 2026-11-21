const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { isLoggedIn } = require("../middleware/authMiddleware");

// POST /api/claims - Submit a claim with secret proof ~ Gian

module.exports = router;
