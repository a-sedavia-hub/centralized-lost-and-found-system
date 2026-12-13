async function createNotification(db, { userId, message }) {
  if (!userId || !message) return null;

  const [result] = await db.query(
    `INSERT INTO notification (user_id, notification_message, is_read)
     VALUES (?, ?, FALSE)`,
    [userId, message]
  );

  return result.insertId;
}

module.exports = { createNotification };