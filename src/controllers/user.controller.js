const { z } = require('zod');
const userService = require('../services/user.service');

const createUserSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
  role: z.enum(['admin', 'agent', 'customer']),
});

async function create(req, res) {
  const user = await userService.createUser(req.user.tenantId, req.body);
  res.status(201).json(user);
}

async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const result = await userService.listUsers(req.user.tenantId, { page, limit });
  res.status(200).json(result);
}

module.exports = { createUserSchema, create, list };