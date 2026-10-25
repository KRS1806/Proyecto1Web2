const { Router } = require('express');
const controller = require('../controllers/bandController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);
router.post('/', controller.createBand);
router.get('/', controller.listBands);
router.get('/:id', controller.getBand);
router.put('/:id', controller.updateBand);
router.delete('/:id', controller.deleteBand);
router.get('/:id/musicians', controller.getBandMusicians);
router.get('/:id/bookings', controller.getBandBookings);

module.exports = router;
