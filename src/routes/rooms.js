const { Router } = require('express');
const controller = require('../controllers/roomController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);
router.post('/', controller.createRoom);
router.get('/', controller.listRooms);
router.get('/stats', controller.getRoomStats);
router.get('/:id', controller.getRoom);
router.put('/:id', controller.updateRoom);
router.delete('/:id', controller.deleteRoom);
router.get('/:id/schedule', controller.getRoomSchedule);

module.exports = router;
