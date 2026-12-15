const express = require('express');
const { body } = require('express-validator');
const bookingController = require('../controllers/bookingController');
const reviewController = require('../controllers/reviewController');
const { requireAuth, requireCustomer } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/new/:serviceId', requireCustomer, bookingController.getNew);

router.post(
  '/',
  requireCustomer,
  [
    body('serviceId').isMongoId().withMessage('Invalid service.'),
    body('scheduledDate').isISO8601().withMessage('Choose a valid date.'),
    body('startTime')
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage('Choose a valid start time.'),
    body('endTime')
      .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
      .withMessage('Choose a valid end time.'),
    body('address').trim().notEmpty().withMessage('Address is required.').isLength({ max: 300 }),
    body('locality').trim().notEmpty().withMessage('Locality is required.'),
    body('notes').optional().isLength({ max: 500 }),
  ],
  handleValidation,
  bookingController.postCreate
);

router.get('/:id', requireAuth, bookingController.getShow);
router.post('/:id/cancel', requireCustomer, bookingController.postCancel);
router.post(
  '/:id/review',
  requireCustomer,
  [
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').optional().isLength({ max: 600 }),
  ],
  handleValidation,
  reviewController.postCreate
);

module.exports = router;
