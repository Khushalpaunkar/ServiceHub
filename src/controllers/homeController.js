const Category = require('../models/Category');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const { APPROVAL_STATUS, BOOKING_STATUS } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');

const index = catchAsync(async (req, res) => {
  const [categories, featuredProvidersRaw, featuredServicesRaw, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    ProviderProfile.find({ approvalStatus: APPROVAL_STATUS.APPROVED })
      .populate('user', 'name isActive')
      .sort({ ratingAvg: -1, reviewCount: -1 })
      .limit(12)
      .lean(),
    Service.find({ isActive: true })
      .populate('category', 'name slug icon')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name isActive' } })
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
    Promise.all([
      ProviderProfile.countDocuments({ approvalStatus: APPROVAL_STATUS.APPROVED }),
      Service.countDocuments({ isActive: true }),
      Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
    ]),
  ]);

  const [providerCount, serviceCount, completedCount] = counts;
  const featuredProviders = featuredProvidersRaw.filter((p) => p.user && p.user.isActive !== false).slice(0, 6);
  const featuredServices = featuredServicesRaw.filter((s) => s.provider && s.provider.user && s.provider.user.isActive !== false).slice(0, 8);

  res.render('home/index', {
    title: 'ServiceHub - Find. Connect. Book.',
    pageClass: 'home-page',
    categories,
    featuredProviders,
    featuredServices,
    providerCount,
    serviceCount,
    completedCount,
  });
});

module.exports = { index };

