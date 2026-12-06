const mongoose = require('mongoose');
const { getTenantId } = require('../utils/tenantContext');

function requireTenant() {
  const tenantId = getTenantId();
  if (!tenantId) {
    // Fail closed: no tenant context means no data access at all
    throw new Error('Tenant context is missing');
  }
  return tenantId;
}

module.exports = function tenantPlugin(schema) {
  schema.add({
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
  });

  // Every read, update and delete query is limited to the current tenant
  const queryOps = [
    'find',
    'findOne',
    'findOneAndUpdate',
    'findOneAndDelete',
    'findOneAndReplace',
    'updateOne',
    'updateMany',
    'replaceOne',
    'deleteOne',
    'deleteMany',
    'countDocuments',
  ];

  queryOps.forEach((op) => {
    schema.pre(op, function () {
      this.where({ tenantId: requireTenant() });
    });
  });

  // Every new document gets the tenant from the token, whatever the body says
  schema.pre('validate', function () {
    if (this.isNew) {
      this.tenantId = requireTenant();
    }
  });

  // Aggregations (used later for /stats) are limited too
  schema.pre('aggregate', function () {
    const tenantId = new mongoose.Types.ObjectId(requireTenant());
    this.pipeline().unshift({ $match: { tenantId } });
  });
};