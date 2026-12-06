const router = require('express').Router();
const validate = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  tokenSchema,
  register,
  login,
  refresh,
  logout,
} = require('../controllers/auth.controller');

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(tokenSchema), refresh);
router.post('/logout', validate(tokenSchema), logout);

module.exports = router;