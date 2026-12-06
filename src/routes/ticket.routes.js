const router = require('express').Router();
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { withTenant } = require('../middleware/tenant');
const c = require('../controllers/ticket.controller');

// Every ticket route: first check the token, then set the tenant context
router.use(authenticate, withTenant);

router.post('/', validate(c.createTicketSchema), c.create);
router.get('/', validate(c.listQuerySchema, 'query'), c.list);
router.get('/:id', c.get);
router.patch('/:id', authorize('admin', 'agent'), validate(c.updateTicketSchema), c.update);
router.delete('/:id', authorize('admin'), c.remove);

router.post('/:id/comments', validate(c.commentSchema), c.addComment);
router.get('/:id/comments', c.listComments);

module.exports = router;