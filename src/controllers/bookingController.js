const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const {
  APPROVAL_STATUS,
  BOOKING_STATUS,
  BOOKING_STATUS_LABELS,
  ROLES,
} = require('../utils/constants');
const { hasOverlap, toMinutes } = require('../services/bookingService');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

function startOfToday() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

const getNew = catchAsync(async (req, res, next) => {
  const service = await Service.findOne({ _id: req.params.serviceId, isActive: true })
    .populate('category', 'name')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .lean();

  if (!service || !service.provider || service.provider.approvalStatus !== APPROVAL_STATUS.APPROVED) {
    return next(new AppError('This service is not available for booking.', 404));
  }

  const tomorrow = new Date(startOfToday());
  tomorrow.setDate(tomorrow.getDate() + 1);

  return res.render('bookings/new', {
    title: `Book ${service.title}`,
    pageClass: 'booking-page',
    service,
    minDate: tomorrow.toISOString().slice(0, 10),
    form: {},
    errors: [],
  });
});

const postCreate = catchAsync(async (req, res, next) => {
  const { serviceId, scheduledDate, startTime, endTime, address, locality, notes = '' } = req.body;

  const service = await Service.findOne({ _id: serviceId, isActive: true })
    .populate('provider')
    .lean();
  if (!service || !service.provider || service.provider.approvalStatus !== APPROVAL_STATUS.APPROVED) {
    req.flash('error', 'This service is not available for booking.');
    return res.redirect('/services');
  }

  const date = new Date(`${scheduledDate}T00:00:00`);
  if (Number.isNaN(date.getTime()) || date < startOfToday()) {
    req.flash('error', 'Please choose a valid date (today or later).');
    return res.redirect(`/bookings/new/${serviceId}`);
  }

  if (toMinutes(startTime) >= toMinutes(endTime)) {
    req.flash('error', 'End time must be after start time.');
    return res.redirect(`/bookings/new/${serviceId}`);
  }

  const overlap = await hasOverlap(service.provider._id, date, startTime, endTime);
  if (overlap) {
    req.flash('error', 'That provider already has a booking in this time slot. Please pick another time.');
    return res.redirect(`/bookings/new/${serviceId}`);
  }

  const booking = await Booking.create({
    customer: req.user._id,
    provider: service.provider._id,
    service: service._id,
    category: service.category,
    scheduledDate: date,
    timeSlot: { start: startTime, end: endTime },
    address,
    locality,
    notes,
    priceAtBooking: service.price,
    status: BOOKING_STATUS.PENDING,
    statusHistory: [
      {
        status: BOOKING_STATUS.PENDING,
        changedBy: req.user._id,
        changedByRole: req.user.role,
        note: 'Booking requested by customer',
      },
    ],
  });

  req.flash('success', 'Booking request sent! The provider will respond shortly.');
  return res.redirect(`/bookings/${booking._id}`);
});

async function loadAuthorizedBooking(req) {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email phone' } })
    .populate('service', 'title price priceUnit durationMinutes')
    .populate('category', 'name')
    .populate('customer', 'name email phone locality');

  if (!booking) return { booking: null, authorized: false };

  const role = req.user.role;
  if (role === ROLES.ADMIN) return { booking, authorized: true };
  if (role === ROLES.CUSTOMER && String(booking.customer._id) === String(req.user._id)) {
    return { booking, authorized: true };
  }
  if (
    role === ROLES.PROVIDER &&
    booking.provider &&
    String(booking.provider.user._id) === String(req.user._id)
  ) {
    return { booking, authorized: true };
  }
  return { booking, authorized: false };
}

const getShow = catchAsync(async (req, res, next) => {
  const { booking, authorized } = await loadAuthorizedBooking(req);
  if (!booking) return next(new AppError('Booking not found.', 404));
  if (!authorized) return next(new AppError('You do not have access to this booking.', 403));

  let existingReview = null;
  if (req.user.role === ROLES.CUSTOMER) {
    existingReview = await Review.findOne({ booking: booking._id }).lean();
  }

  let canReview = false;
  if (
    req.user.role === ROLES.CUSTOMER &&
    booking.status === BOOKING_STATUS.COMPLETED &&
    !existingReview
  ) {
    canReview = true;
  }

  const canCancel =
    req.user.role === ROLES.CUSTOMER &&
    String(booking.customer._id) === String(req.user._id) &&
    [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(booking.status);

  return res.render('bookings/show', {
    title: `Booking #${String(booking._id).slice(-6).toUpperCase()}`,
    pageClass: 'booking-page',
    booking,
    statusLabels: BOOKING_STATUS_LABELS,
    existingReview,
    canReview,
    canCancel,
  });
});

const postCancel = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (String(booking.customer) !== String(req.user._id)) {
    return next(new AppError('You can only cancel your own bookings.', 403));
  }
  if (![BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED].includes(booking.status)) {
    req.flash('error', 'This booking can no longer be cancelled.');
    return res.redirect(`/bookings/${booking._id}`);
  }

  const reason = (req.body.reason || '').trim().slice(0, 300);
  booking.status = BOOKING_STATUS.CANCELLED;
  booking.cancellationReason = reason;
  booking.statusHistory.push({
    status: BOOKING_STATUS.CANCELLED,
    changedBy: req.user._id,
    changedByRole: req.user.role,
    note: reason || 'Cancelled by customer',
  });
  await booking.save();

  req.flash('success', 'Booking cancelled.');
  return res.redirect(`/bookings/${booking._id}`);
});

const myBookings = catchAsync(async (req, res) => {
  const status = req.query.status || '';
  const filter = { customer: req.user._id };
  if (status && Object.values(BOOKING_STATUS).includes(status)) {
    filter.status = status;
  }

  const bookings = await Booking.find(filter)
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title price priceUnit')
    .populate('category', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const reviewed = await Review.find({ customer: req.user._id }).select('booking').lean();
  const reviewedIds = new Set(reviewed.map((r) => String(r.booking)));

  res.render('customer/bookings', {
    title: 'My bookings',
    pageClass: 'dashboard-page',
    active: 'bookings',
    bookings,
    reviewedIds,
    selectedStatus: status,
    statusLabels: BOOKING_STATUS_LABELS,
  });
});

module.exports = { getNew, postCreate, getShow, postCancel, myBookings, loadAuthorizedBooking };
