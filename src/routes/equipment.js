const { Router } = require('express');
const controller = require('../controllers/equipmentController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);
router.post('/', controller.createEquipment);
router.get('/', controller.listEquipment);
router.get('/stats', controller.getEquipmentStats);
router.get('/:id', controller.getEquipment);
router.put('/:id', controller.updateEquipment);
router.delete('/:id', controller.deleteEquipment);

module.exports = router;
