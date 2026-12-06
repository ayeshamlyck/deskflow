const { z } = require('zod');
const authService = require('../services/auth.service');

const registerSchema = z.object({
  companyName: z.string().trim().min(2),
  adminName: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
});

async function register(req, res) {
  const result = await authService.registerCompany(req.body);
  res.status(201).json(result);
}

module.exports = { registerSchema, register };