require("dotenv").config();
const express = require("express");
const session = require("express-session");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const app = express();
const PORT = process.env.PORT || 5000;
const db = require("./config/db");

const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, "")); // Remove trailing slashes

// Middleware Setup
app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set("trust proxy", 1); // Trust first proxy for secure cookies

// Session Handling
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "cvsu_lost_and_found_secret_key",
    resave: false,
    saveUninitialized: false, // Change to true so the session object is initialized immediately
    proxy: true,
    cookie: {
      secure: isProduction, // Set to true in production for HTTPS
      httpOnly: true,
      sameSite: isProduction ? "none" : "lax", // Use 'none' for cross-site cookies in production
      maxAge: 1000 * 60 * 60 * 24, // 1 day
    },
  }),
);

// Static Uploads Folder
app.use("/uploads", express.static("uploads"));

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/auth", require("./routes/passwordresetRoutes"));
app.use("/api/items", require("./routes/itemRoutes"));
app.use("/api/claims", require("./routes/claimRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

// Root Health Check Route
app.get("/", (req, res) => {
  res.send("Lost and Found API is running");
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
