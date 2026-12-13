const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { isLoggedIn } = require("../middleware/authMiddleware");

// GET /api/notifications - fetch current user's notifications and unread count
router.get("/", isLoggedIn, async (req, res) => {
  try {
    const userId = req.session.user_id;

    const [notifications] = await db.query(
      `SELECT
         notification_id,
         user_id,
         notification_message,
         is_read,
         date_created
       FROM notification
       WHERE user_id = ?
       ORDER BY date_created DESC, notification_id DESC`,
      [userId],
    );

    const unreadCount = notifications.filter((n) => !n.is_read).length;

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching notifications",
    });
  }
});

// PATCH /api/notifications/read-all - mark all notifications for the user as read
router.patch("/read-all", isLoggedIn, async (req, res) => {
  try {
    const userId = req.session.user_id;

    await db.query(
      `UPDATE notification
       SET is_read = TRUE
       WHERE user_id = ? AND is_read = FALSE`,
      [userId],
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
    });
  } catch (err) {
    console.error("Error marking notifications as read:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while updating notifications",
    });
  }
});

// PATCH /api/notifications/:id/read - mark one notification as read
router.patch("/:id/read", isLoggedIn, async (req, res) => {
  try {
    const userId = req.session.user_id;
    const notificationId = Number(req.params.id);

    if (!Number.isInteger(notificationId) || notificationId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification id",
      });
    }

    const [result] = await db.query(
      `UPDATE notification
       SET is_read = TRUE
       WHERE notification_id = ? AND user_id = ?`,
      [notificationId, userId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
    });
  } catch (err) {
    console.error("Error marking notification as read:", err);
    return res.status(500).json({
      success: false,
      message: "Server error while updating notification",
    });
  }
});

module.exports = router;