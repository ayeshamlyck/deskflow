const bcrypt = require('bcryptjs');
const Tenant = require('../models/tenant.model');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');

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

module.exports = { registerCompany };