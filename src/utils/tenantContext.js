const { AsyncLocalStorage } = require('node:async_hooks');

const storage = new AsyncLocalStorage();

function runWithTenant(tenantId, fn) {
  return storage.run({ tenantId: String(tenantId) }, fn);
}

function getTenantId() {
  const store = storage.getStore();
  return store ? store.tenantId : undefined;
}

module.exports = { runWithTenant, getTenantId };