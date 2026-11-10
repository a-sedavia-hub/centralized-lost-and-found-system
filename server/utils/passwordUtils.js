const bcrypt = require("bcryptjs");

// Hash a user's password
const hashPassword = async (password) => {

  // Validate password input
  if (typeof password !== "string" || password.length === 0) {
    throw new Error("A valid password is required.");
  }

  // Check bcrypt's 72-byte limitation
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password exceeds bcrypt's 72-byte limit.");
  }

  const saltRounds = 12;

  return bcrypt.hash(password, saltRounds);
};

// Compare entered password with stored hash
const comparePassword = async (password, hashedPassword) => {

  if (typeof password !== "string" ||
      typeof hashedPassword !== "string") {
    return false;
  }

  if (bcrypt.truncates(password)) {
    return false;
  }

  return bcrypt.compare(password, hashedPassword);
};


module.exports = {
  hashPassword,
  comparePassword
};
