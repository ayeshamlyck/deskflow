const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), tenantId: String(user.tenantId), role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TTL_SECONDS }
  );
}

function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  ACCESS_TTL_SECONDS,
  REFRESH_TTL_MS,
  signAccessToken,
  generateRefreshToken,
  hashToken,
};