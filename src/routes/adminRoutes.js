const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(requireAdmin);

router.get('/', adminController.getDashboard);

router.get('/users', adminController.getUsers);
router.post('/users/:id/toggle', adminController.postToggleUser);

router.get('/providers', adminController.getProviders);
router.post('/providers/:id/approval', adminController.postProviderApproval);

router.get('/categories', adminController.getCategories);
router.get('/categories/new', adminController.getNewCategory);
router.post(
  '/categories',
  [
    body('name').trim().notEmpty().withMessage('Category name is required.').isLength({ max: 80 }),
    body('description').optional().isLength({ max: 300 }),
    body('icon').optional().isLength({ max: 40 }),
  ],
  handleValidation,
  adminController.postNewCategory
);
router.get('/categories/:id/edit', adminController.getEditCategory);
router.post(
  '/categories/:id',
  [
    body('name').trim().notEmpty().withMessage('Category name is required.').isLength({ max: 80 }),
    body('description').optional().isLength({ max: 300 }),
    body('icon').optional().isLength({ max: 40 }),
  ],
  handleValidation,
  adminController.postEditCategory
);
router.post('/categories/:id/toggle', adminController.postToggleCategory);
router.post('/categories/:id/delete', adminController.postDeleteCategory);

router.get('/bookings', adminController.getBookings);

module.exports = router;
