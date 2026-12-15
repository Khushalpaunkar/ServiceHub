const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const bookingController = require('../controllers/bookingController');
const { requireCustomer } = require('../middleware/auth');

const router = express.Router();

router.use(requireCustomer);

router.get('/', dashboardController.customerDashboard);
router.get('/bookings', bookingController.myBookings);
router.get('/profile', dashboardController.customerProfile);

module.exports = router;
