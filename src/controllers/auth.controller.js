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

const tokenSchema = z.object({
  refreshToken: z.string().min(1),
});

async function register(req, res) {
  const result = await authService.registerCompany(req.body);
  res.status(201).json(result);
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.status(200).json(result);
}

async function refresh(req, res) {
  const result = await authService.refresh(req.body);
  res.status(200).json(result);
}

async function logout(req, res) {
  await authService.logout(req.body);
  res.status(204).send();
}

module.exports = {
  registerSchema,
  loginSchema,
  tokenSchema,
  register,
  login,
  refresh,
  logout,
};