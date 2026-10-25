const { Router } = require('express');

const router = Router();

router.use('/rooms', require('./rooms'));
router.use('/bands', require('./bands'));
router.use('/musicians', require('./musicians'));
router.use('/equipment', require('./equipment'));
router.use('/bookings', require('./bookings'));
router.use('/loans', require('./loans'));

module.exports = router;
