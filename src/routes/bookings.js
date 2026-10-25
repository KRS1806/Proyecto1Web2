const { Router } = require('express');
const controller = require('../controllers/bookingController');
const { checkIdParam } = require('../utils/validate');

const router = Router();

router.param('id', checkIdParam);

router.post('/', controller.createBooking);
router.get('/', controller.listBookings);
router.get('/stats', controller.getBookingStats);
router.get('/:id', controller.getBooking);
router.put('/:id', controller.updateBooking);
router.patch('/:id/cancel', controller.cancelBooking);

module.exports = router;
