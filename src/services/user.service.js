const bcrypt = require('bcryptjs');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');

function toPublic(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function createUser(tenantId, { name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'This email is already registered');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ tenantId, name, email, passwordHash, role });
  return toPublic(user);
}

async function listUsers(tenantId, { page, limit }) {
  const filter = { tenantId };
  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);
  return { items: items.map(toPublic), page, limit, total };
}

module.exports = { createUser, listUsers };