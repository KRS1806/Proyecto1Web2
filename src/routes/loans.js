const { Router } = require('express');
const controller = require('../controllers/loanController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);
router.get('/', controller.listLoans);
router.get('/:id', controller.getLoan);

module.exports = router;
