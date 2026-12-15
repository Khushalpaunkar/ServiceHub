const Booking = require('../models/Booking');
const Review = require('../models/Review');
const ProviderProfile = require('../models/ProviderProfile');
const { BOOKING_STATUS, ROLES } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

async function recalcProviderRating(providerId) {
  const agg = await Review.aggregate([
    { $match: { provider: providerId } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const avg = agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0;
  const count = agg[0] ? agg[0].count : 0;
  await ProviderProfile.findByIdAndUpdate(providerId, {
    ratingAvg: avg,
    reviewCount: count,
  });
}

const postCreate = catchAsync(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return next(new AppError('Booking not found.', 404));

  if (req.user.role !== ROLES.CUSTOMER || String(booking.customer) !== String(req.user._id)) {
    return next(new AppError('You can only review your own completed bookings.', 403));
  }
  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    req.flash('error', 'You can only review completed bookings.');
    return res.redirect(`/bookings/${booking._id}`);
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) {
    req.flash('error', 'You have already reviewed this booking.');
    return res.redirect(`/bookings/${booking._id}`);
  }

  const rating = parseInt(req.body.rating, 10);
  const comment = (req.body.comment || '').trim().slice(0, 600);

  await Review.create({
    customer: req.user._id,
    provider: booking.provider,
    booking: booking._id,
    rating,
    comment,
  });

  await recalcProviderRating(booking.provider);

  req.flash('success', 'Thanks for your review!');
  return res.redirect(`/bookings/${booking._id}`);
});

module.exports = { postCreate, recalcProviderRating };
