const express = require('express');
const { body } = require('express-validator');
const providerDashboardController = require('../controllers/providerDashboardController');
const { requireProvider } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { PRICE_UNITS } = require('../utils/constants');

const router = express.Router();

router.use(requireProvider);

router.get('/', providerDashboardController.getDashboard);

router.get('/profile', providerDashboardController.getProfile);
router.post(
  '/profile',
  [
    body('businessName').trim().notEmpty().withMessage('Business name is required.').isLength({ max: 120 }),
    body('locality').trim().notEmpty().withMessage('Locality is required.'),
    body('bio').optional().isLength({ max: 1000 }),
    body('experienceYears').optional().isInt({ min: 0, max: 60 }).withMessage('Experience must be 0-60 years.'),
  ],
  handleValidation,
  providerDashboardController.postProfile
);

router.get('/services', providerDashboardController.getServices);
router.get('/services/new', providerDashboardController.getNewService);
router.post(
  '/services',
  [
    body('title').trim().notEmpty().withMessage('Service title is required.').isLength({ max: 120 }),
    body('category').isMongoId().withMessage('Choose a valid category.'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number.'),
    body('priceUnit').optional().isIn(PRICE_UNITS).withMessage('Invalid price unit.'),
    body('durationMinutes').optional().isInt({ min: 15, max: 1440 }),
    body('description').optional().isLength({ max: 1000 }),
  ],
  handleValidation,
  providerDashboardController.postNewService
);
router.get('/services/:id/edit', providerDashboardController.getEditService);
router.post(
  '/services/:id',
  [
    body('title').trim().notEmpty().withMessage('Service title is required.').isLength({ max: 120 }),
    body('category').isMongoId().withMessage('Choose a valid category.'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number.'),
    body('priceUnit').optional().isIn(PRICE_UNITS).withMessage('Invalid price unit.'),
    body('durationMinutes').optional().isInt({ min: 15, max: 1440 }),
    body('description').optional().isLength({ max: 1000 }),
  ],
  handleValidation,
  providerDashboardController.postEditService
);
router.post('/services/:id/toggle', providerDashboardController.postToggleService);
router.post('/services/:id/delete', providerDashboardController.postDeleteService);

router.get('/bookings', providerDashboardController.getBookings);
router.post('/bookings/:id/status', providerDashboardController.postUpdateBookingStatus);

module.exports = router;
