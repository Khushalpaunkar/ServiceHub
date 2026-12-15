const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { requireGuest, requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.get('/register', requireGuest, authController.getRegister);
router.post(
  '/register',
  requireGuest,
  [
    body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }),
    body('email').isEmail().withMessage('Enter a valid email.').normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters.'),
    body('role').optional().isIn(['customer', 'provider']),
    body('phone')
      .optional({ checkFalsy: true })
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Phone must be a valid 10-digit Indian mobile number.'),
    body('businessName')
      .if(body('role').equals('provider'))
      .trim()
      .notEmpty()
      .withMessage('Business name is required for providers.')
      .isLength({ max: 120 }),
    body('locality')
      .if(body('role').equals('provider'))
      .trim()
      .notEmpty()
      .withMessage('Locality is required for providers.'),
  ],
  handleValidation,
  authController.postRegister
);

router.get('/login', requireGuest, authController.getLogin);
router.post(
  '/login',
  requireGuest,
  [
    body('email').isEmail().withMessage('Enter a valid email.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  handleValidation,
  authController.postLogin
);

router.post('/logout', requireAuth, authController.postLogout);

module.exports = router;
