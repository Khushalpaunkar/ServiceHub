const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { BOOKING_STATUS, APPROVAL_STATUS, ROLES } = require('../utils/constants');

async function getAdminStats() {
  const [
    totalUsers,
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalCategories,
    totalServices,
    totalBookings,
    bookingsByStatus,
    recentBookings,
    avgRating,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: ROLES.CUSTOMER }),
    ProviderProfile.countDocuments(),
    ProviderProfile.countDocuments({ approvalStatus: APPROVAL_STATUS.PENDING }),
    ProviderProfile.countDocuments({ approvalStatus: APPROVAL_STATUS.APPROVED }),
    Category.countDocuments(),
    Service.countDocuments(),
    Booking.countDocuments(),
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('customer', 'name email')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
      .populate('service', 'title')
      .lean(),
    Review.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' } } }]),
  ]);

  const statusCounts = Object.values(BOOKING_STATUS).reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});
  bookingsByStatus.forEach((row) => {
    if (row._id) statusCounts[row._id] = row.count;
  });

  return {
    totalUsers,
    totalCustomers,
    totalProviders,
    pendingProviders,
    approvedProviders,
    totalCategories,
    totalServices,
    totalBookings,
    statusCounts,
    recentBookings,
    avgRating: avgRating[0] ? Math.round(avgRating[0].avg * 10) / 10 : 0,
  };
}

async function getProviderStats(providerProfileId) {
  const [totalServices, activeServices, bookingsByStatus, totalBookings, upcoming] =
    await Promise.all([
      Service.countDocuments({ provider: providerProfileId }),
      Service.countDocuments({ provider: providerProfileId, isActive: true }),
      Booking.aggregate([
        { $match: { provider: providerProfileId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Booking.countDocuments({ provider: providerProfileId }),
      Booking.find({
        provider: providerProfileId,
        status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS] },
      })
        .sort({ scheduledDate: 1 })
        .limit(5)
        .populate('customer', 'name')
        .populate('service', 'title')
        .lean(),
    ]);

  const statusCounts = Object.values(BOOKING_STATUS).reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {});
  bookingsByStatus.forEach((row) => {
    if (row._id) statusCounts[row._id] = row.count;
  });

  return { totalServices, activeServices, totalBookings, statusCounts, upcoming };
}

async function getCustomerStats(customerId) {
  const bookings = await Booking.find({ customer: customerId })
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title price priceUnit')
    .populate('category', 'name')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  const [total, completed, active, reviewedBookingIds] = await Promise.all([
    Booking.countDocuments({ customer: customerId }),
    Booking.countDocuments({ customer: customerId, status: BOOKING_STATUS.COMPLETED }),
    Booking.countDocuments({
      customer: customerId,
      status: { $in: [BOOKING_STATUS.PENDING, BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.IN_PROGRESS] },
    }),
    Review.find({ customer: customerId }).select('booking').lean(),
  ]);

  return {
    recentBookings: bookings,
    total,
    completed,
    active,
    reviewedBookingIds: reviewedBookingIds.map((r) => String(r.booking)),
  };
}

module.exports = { getAdminStats, getProviderStats, getCustomerStats };
