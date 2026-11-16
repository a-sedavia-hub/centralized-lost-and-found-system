const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const db = require("../config/db");

// Multer Setup - Configure storage for uploaded photos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/"); // Save files in the root /upload folder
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
//GET /api/items -> Gian
module.exports = router;
