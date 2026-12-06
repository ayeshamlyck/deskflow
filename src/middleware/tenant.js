const { runWithTenant } = require('../utils/tenantContext');

// Must run AFTER authenticate, because it reads req.user.tenantId (from the verified token)
function withTenant(req, res, next) {
  runWithTenant(req.user.tenantId, next);
}

module.exports = { withTenant };