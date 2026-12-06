const router = require('express').Router();
const validate = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  register,
  login,
} = require('../controllers/auth.controller');

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);

module.exports = router;