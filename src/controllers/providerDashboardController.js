const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const {
  APPROVAL_STATUS,
  BOOKING_STATUS,
  BOOKING_STATUS_LABELS,
} = require('../utils/constants');
const { getProviderStats } = require('../services/statsService');
const { canTransition, hasOverlap } = require('../services/bookingService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

async function findProfile(userId) {
  return ProviderProfile.findOne({ user: userId });
}

function normalizeArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

async function getDashboard(req, res) {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const stats = await getProviderStats(profile._id);
  return res.render('provider/dashboard', {
    title: 'Provider dashboard',
    pageClass: 'dashboard-page',
    active: 'overview',
    profile,
    stats,
    statusLabels: BOOKING_STATUS_LABELS,
    approvalStatus: APPROVAL_STATUS,
  });
}

const getProfile = catchAsync(async (req, res) => {
  const [profile, categories] = await Promise.all([
    findProfile(req.user._id),
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);

  res.render('provider/profile', {
    title: 'Provider profile',
    pageClass: 'dashboard-page',
    active: 'profile',
    profile,
    categories,
    selectedCategoryIds: (profile ? profile.categories : []).map((c) => String(c)),
  });
});

const postProfile = catchAsync(async (req, res) => {
  const { businessName, bio = '', locality, experienceYears = 0 } = req.body;
  const categoryIds = normalizeArray(req.body.categories);

  let profile = await findProfile(req.user._id);
  if (!profile) {
    profile = new ProviderProfile({ user: req.user._id });
  }

  profile.businessName = businessName;
  profile.bio = bio;
  profile.locality = locality;
  profile.experienceYears = Number(experienceYears) || 0;
  profile.categories = categoryIds;

  // New or previously rejected profiles go back to pending review.
  if (!profile._id || profile.approvalStatus === APPROVAL_STATUS.REJECTED) {
    profile.approvalStatus = APPROVAL_STATUS.PENDING;
  }

  await profile.save();
  req.flash('success', 'Provider profile saved.');
  return res.redirect('/provider/profile');
});

const getServices = catchAsync(async (req, res) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const services = await Service.find({ provider: profile._id })
    .populate('category', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.render('provider/services', {
    title: 'My services',
    pageClass: 'dashboard-page',
    active: 'services',
    profile,
    services,
  });
});

async function loadCategoriesFor(profile) {
  const filter = { isActive: true };
  if (profile.categories && profile.categories.length) {
    filter._id = { $in: profile.categories };
  }
  const cats = await Category.find(filter).sort({ name: 1 }).lean();
  if (cats.length) return cats;
  return Category.find({ isActive: true }).sort({ name: 1 }).lean();
}

const getNewService = catchAsync(async (req, res) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');
  const categories = await loadCategoriesFor(profile);

  res.render('provider/serviceForm', {
    title: 'Add a service',
    pageClass: 'dashboard-page',
    active: 'services',
    profile,
    categories,
    service: {},
    mode: 'create',
  });
});

const postNewService = catchAsync(async (req, res) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const { title, description = '', category, price, priceUnit, durationMinutes } = req.body;

  await Service.create({
    provider: profile._id,
    category,
    title,
    description,
    price: Number(price),
    priceUnit,
    durationMinutes: Number(durationMinutes) || 60,
  });

  req.flash('success', 'Service added.');
  return res.redirect('/provider/services');
});

const getEditService = catchAsync(async (req, res, next) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const service = await Service.findOne({ _id: req.params.id, provider: profile._id }).lean();
  if (!service) return next(new AppError('Service not found.', 404));

  const categories = await loadCategoriesFor(profile);
  return res.render('provider/serviceForm', {
    title: 'Edit service',
    pageClass: 'dashboard-page',
    active: 'services',
    profile,
    categories,
    service,
    mode: 'edit',
  });
});

const postEditService = catchAsync(async (req, res, next) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const service = await Service.findOne({ _id: req.params.id, provider: profile._id });
  if (!service) return next(new AppError('Service not found.', 404));

  const { title, description = '', category, price, priceUnit, durationMinutes } = req.body;
  service.title = title;
  service.description = description;
  service.category = category;
  service.price = Number(price);
  service.priceUnit = priceUnit;
  service.durationMinutes = Number(durationMinutes) || 60;
  await service.save();

  req.flash('success', 'Service updated.');
  return res.redirect('/provider/services');
});

const postToggleService = catchAsync(async (req, res, next) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const service = await Service.findOne({ _id: req.params.id, provider: profile._id });
  if (!service) return next(new AppError('Service not found.', 404));

  service.isActive = !service.isActive;
  await service.save();
  req.flash('success', `Service ${service.isActive ? 'activated' : 'paused'}.`);
  return res.redirect('/provider/services');
});

const postDeleteService = catchAsync(async (req, res, next) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const service = await Service.findOne({ _id: req.params.id, provider: profile._id });
  if (!service) return next(new AppError('Service not found.', 404));

  const bookingsCount = await Booking.countDocuments({ service: service._id });
  if (bookingsCount > 0) {
    service.isActive = false;
    await service.save();
    req.flash('error', 'This service has bookings, so it was paused instead of deleted.');
    return res.redirect('/provider/services');
  }

  await service.deleteOne();
  req.flash('success', 'Service deleted.');
  return res.redirect('/provider/services');
});

const getBookings = catchAsync(async (req, res) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const status = req.query.status || '';
  const filter = { provider: profile._id };
  if (status && Object.values(BOOKING_STATUS).includes(status)) filter.status = status;

  const bookingsRaw = await Booking.find(filter)
    .populate('customer', 'name email phone locality')
    .populate('service', 'title price priceUnit')
    .populate('category', 'name')
    .sort({ scheduledDate: 1, createdAt: -1 })
    .lean();

  const bookings = bookingsRaw.map((b) => ({
    ...b,
    allowedNext: Object.values(BOOKING_STATUS).filter((s) =>
      canTransition(req.user.role, b.status, s)
    ),
  }));

  res.render('provider/bookings', {
    title: 'Booking requests',
    pageClass: 'dashboard-page',
    active: 'bookings',
    profile,
    bookings,
    selectedStatus: status,
    statusLabels: BOOKING_STATUS_LABELS,
  });
});

const postUpdateBookingStatus = catchAsync(async (req, res, next) => {
  const profile = await findProfile(req.user._id);
  if (!profile) return res.redirect('/provider/profile');

  const booking = await Booking.findOne({ _id: req.params.id, provider: profile._id });
  if (!booking) return next(new AppError('Booking not found.', 404));

  const nextStatus = req.body.status;
  if (!canTransition(req.user.role, booking.status, nextStatus)) {
    req.flash('error', `Cannot change a ${booking.status.replace('_', ' ')} booking to ${String(nextStatus).replace('_', ' ')}.`);
    return res.redirect('/provider/bookings');
  }

  if (nextStatus === BOOKING_STATUS.ACCEPTED) {
    const overlap = await hasOverlap(
      booking.provider,
      booking.scheduledDate,
      booking.timeSlot.start,
      booking.timeSlot.end,
      booking._id
    );
    if (overlap) {
      req.flash('error', 'Another booking already occupies this time slot.');
      return res.redirect('/provider/bookings');
    }
  }

  booking.status = nextStatus;
  booking.statusHistory.push({
    status: nextStatus,
    changedBy: req.user._id,
    changedByRole: req.user.role,
    note: (req.body.note || '').trim().slice(0, 300),
  });
  await booking.save();

  req.flash('success', `Booking marked as ${nextStatus.replace('_', ' ')}.`);
  return res.redirect('/provider/bookings');
});

module.exports = {
  getDashboard,
  getProfile,
  postProfile,
  getServices,
  getNewService,
  postNewService,
  getEditService,
  postEditService,
  postToggleService,
  postDeleteService,
  getBookings,
  postUpdateBookingStatus,
};
