const router = require('express').Router();
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { createUserSchema, create, list } = require('../controllers/user.controller');

router.use(authenticate);

router.post('/', authorize('admin'), validate(createUserSchema), create);
router.get('/', authorize('admin'), list);

module.exports = router;