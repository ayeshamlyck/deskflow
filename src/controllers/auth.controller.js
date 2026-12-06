const { z } = require('zod');
const authService = require('../services/auth.service');

const registerSchema = z.object({
  companyName: z.string().trim().min(2),
  adminName: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

async function register(req, res) {
  const result = await authService.registerCompany(req.body);
  res.status(201).json(result);
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.status(200).json(result);
}

module.exports = { registerSchema, loginSchema, register, login };