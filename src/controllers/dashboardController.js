const Category = require('../models/Category');
const { getCustomerStats } = require('../services/statsService');
const { BOOKING_STATUS_LABELS } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');

const customerDashboard = catchAsync(async (req, res) => {
  const [stats, categories] = await Promise.all([
    getCustomerStats(req.user._id),
    Category.find({ isActive: true }).sort({ name: 1 }).limit(10).lean(),
  ]);

  res.render('customer/dashboard', {
    title: 'My dashboard',
    pageClass: 'dashboard-page',
    active: 'overview',
    stats,
    categories,
    statusLabels: BOOKING_STATUS_LABELS,
  });
});

const customerProfile = catchAsync(async (req, res) => {
  res.render('customer/profile', {
    title: 'My profile',
    pageClass: 'dashboard-page',
    active: 'profile',
    user: req.user,
  });
});

module.exports = { customerDashboard, customerProfile };
