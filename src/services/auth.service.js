const bcrypt = require('bcryptjs');
const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
const RefreshToken = require('../models/refreshToken.model');
const AppError = require('../utils/AppError');
const {
  ACCESS_TTL_SECONDS,
  REFRESH_TTL_MS,
  signAccessToken,
  generateRefreshToken,
  hashToken,
} = require('../utils/tokens');

async function registerCompany({ companyName, adminName, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'This email is already registered');

  const tenant = await Tenant.create({ name: companyName });

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await User.create({
      tenantId: tenant._id,
      name: adminName,
      email,
      passwordHash,
      role: 'admin',
    });
    return {
      tenant: { id: tenant._id, name: tenant.name },
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    };
  } catch (err) {
    await Tenant.deleteOne({ _id: tenant._id });
    throw err;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({ email });
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));
  if (!passwordOk) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = generateRefreshToken();

  await RefreshToken.create({
    userId: user._id,
    tenantId: user.tenantId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: ACCESS_TTL_SECONDS,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  };
}

module.exports = { registerCompany, login };