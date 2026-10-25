const { Router } = require('express');
const controller = require('../controllers/musicianController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);
router.post('/', controller.createMusician);
router.get('/', controller.listMusicians);
router.get('/:id', controller.getMusician);
router.put('/:id', controller.updateMusician);
router.delete('/:id', controller.deleteMusician);

module.exports = router;
