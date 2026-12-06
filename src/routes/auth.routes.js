const router = require('express').Router();
const validate = require('../middleware/validate');
const { registerSchema, register } = require('../controllers/auth.controller');

router.post('/register', validate(registerSchema), register);

module.exports = router;