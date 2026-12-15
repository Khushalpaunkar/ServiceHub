const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const {
  APPROVAL_STATUS,
  APPROVAL_STATUS_VALUES,
  BOOKING_STATUS,
  BOOKING_STATUS_LABELS,
  ROLE_VALUES,
} = require('../utils/constants');
const { getAdminStats } = require('../services/statsService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getDashboard = catchAsync(async (req, res) => {
  const stats = await getAdminStats();
  res.render('admin/dashboard', {
    title: 'Admin dashboard',
    pageClass: 'dashboard-page admin-page',
    active: 'overview',
    stats,
    statusLabels: BOOKING_STATUS_LABELS,
  });
});

const getUsers = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.role && ROLE_VALUES.includes(req.query.role)) filter.role = req.query.role;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200).lean();
  res.render('admin/users', {
    title: 'Manage users',
    pageClass: 'dashboard-page admin-page',
    active: 'users',
    users,
    filters: { role: req.query.role || '', q: req.query.q || '' },
  });
});

const postToggleUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));
  if (String(user._id) === String(req.user._id)) {
    req.flash('error', 'You cannot deactivate your own admin account.');
    return res.redirect('/admin/users');
  }
  user.isActive = !user.isActive;
  await user.save();
  req.flash('success', `User ${user.isActive ? 'reactivated' : 'deactivated'}.`);
  return res.redirect('/admin/users');
});

const getProviders = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.approvalStatus && APPROVAL_STATUS_VALUES.includes(req.query.approvalStatus)) {
    filter.approvalStatus = req.query.approvalStatus;
  }

  const providers = await ProviderProfile.find(filter)
    .populate('user', 'name email phone isActive')
    .populate('categories', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.render('admin/providers', {
    title: 'Manage providers',
    pageClass: 'dashboard-page admin-page',
    active: 'providers',
    providers,
    filters: { approvalStatus: req.query.approvalStatus || '' },
    approvalStatuses: APPROVAL_STATUS_VALUES,
  });
});

const postProviderApproval = catchAsync(async (req, res, next) => {
  const { status } = req.body;
  if (![APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED].includes(status)) {
    req.flash('error', 'Invalid approval status.');
    return res.redirect('/admin/providers');
  }

  const provider = await ProviderProfile.findById(req.params.id);
  if (!provider) return next(new AppError('Provider not found.', 404));

  provider.approvalStatus = status;
  await provider.save();
  req.flash('success', `Provider ${status === APPROVAL_STATUS.APPROVED ? 'approved' : 'rejected'}.`);
  return res.redirect('/admin/providers');
});

const getCategories = catchAsync(async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    ProviderProfile.aggregate([{ $unwind: '$categories' }, { $group: { _id: '$categories', count: { $sum: 1 } } }]),
  ]);
  const countMap = counts.reduce((acc, c) => {
    acc[String(c._id)] = c.count;
    return acc;
  }, {});

  res.render('admin/categories', {
    title: 'Manage categories',
    pageClass: 'dashboard-page admin-page',
    active: 'categories',
    categories,
    countMap,
  });
});

const getNewCategory = catchAsync(async (req, res) => {
  res.render('admin/categoryForm', {
    title: 'Add category',
    pageClass: 'dashboard-page admin-page',
    active: 'categories',
    category: {},
    mode: 'create',
  });
});

const postNewCategory = catchAsync(async (req, res) => {
  const { name, description = '', icon = 'tools' } = req.body;
  await Category.create({ name, description, icon });
  req.flash('success', 'Category added.');
  return res.redirect('/admin/categories');
});

const getEditCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id).lean();
  if (!category) return next(new AppError('Category not found.', 404));
  res.render('admin/categoryForm', {
    title: 'Edit category',
    pageClass: 'dashboard-page admin-page',
    active: 'categories',
    category,
    mode: 'edit',
  });
});

const postEditCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new AppError('Category not found.', 404));
  const { name, description = '', icon = 'tools' } = req.body;
  category.name = name;
  category.description = description;
  category.icon = icon;
  await category.save();
  req.flash('success', 'Category updated.');
  return res.redirect('/admin/categories');
});

const postToggleCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new AppError('Category not found.', 404));
  category.isActive = !category.isActive;
  await category.save();
  req.flash('success', `Category ${category.isActive ? 'activated' : 'hidden'}.`);
  return res.redirect('/admin/categories');
});

const postDeleteCategory = catchAsync(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new AppError('Category not found.', 404));
  const [serviceCount, providerCount] = await Promise.all([
    Service.countDocuments({ category: category._id }),
    ProviderProfile.countDocuments({ categories: category._id }),
  ]);
  if (serviceCount > 0 || providerCount > 0) {
    category.isActive = false;
    await category.save();
    req.flash('error', 'Category is in use, so it was hidden instead of deleted.');
    return res.redirect('/admin/categories');
  }
  await category.deleteOne();
  req.flash('success', 'Category deleted.');
  return res.redirect('/admin/categories');
});

const getBookings = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.status && Object.values(BOOKING_STATUS).includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const bookings = await Booking.find(filter)
    .populate('customer', 'name email')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title price')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.render('admin/bookings', {
    title: 'All bookings',
    pageClass: 'dashboard-page admin-page',
    active: 'bookings',
    bookings,
    statusLabels: BOOKING_STATUS_LABELS,
    selectedStatus: req.query.status || '',
  });
});

module.exports = {
  getDashboard,
  getUsers,
  postToggleUser,
  getProviders,
  postProviderApproval,
  getCategories,
  getNewCategory,
  postNewCategory,
  getEditCategory,
  postEditCategory,
  postToggleCategory,
  postDeleteCategory,
  getBookings,
};
