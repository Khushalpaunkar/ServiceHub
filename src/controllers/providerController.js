const Category = require('../models/Category');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const { APPROVAL_STATUS, BOOKING_STATUS } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

const PAGE_SIZE = 9;

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const list = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const filter = { approvalStatus: APPROVAL_STATUS.APPROVED };

  if (req.query.locality) filter.locality = req.query.locality;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    filter.businessName = rx;
  }
  if (req.query.category) {
    const category = await Category.findOne({ slug: req.query.category }).lean();
    filter.categories = category ? category._id : null;
  }

  const [categories, total, providersRaw] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    ProviderProfile.countDocuments(filter),
    ProviderProfile.find(filter)
      .populate('user', 'name isActive')
      .populate('categories', 'name slug icon')
      .sort({ ratingAvg: -1, reviewCount: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
  ]);
  const providers = providersRaw.filter((p) => p.user && p.user.isActive !== false);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  res.render('providers/index', {
    title: 'Find providers',
    pageClass: 'providers-page',
    categories,
    providers,
    filters: {
      q: req.query.q || '',
      category: req.query.category || '',
      locality: req.query.locality || '',
    },
    pagination: { page, totalPages, total },
  });
});

const show = catchAsync(async (req, res, next) => {
  const provider = await ProviderProfile.findOne({
    _id: req.params.id,
    approvalStatus: APPROVAL_STATUS.APPROVED,
  })
    .populate('user', 'name email phone locality createdAt isActive')
    .populate('categories', 'name slug icon')
    .lean();

  if (!provider || !provider.user || provider.user.isActive === false) {
    return next(new AppError('Provider not found or not approved.', 404));
  }

  const [services, reviews, completedBookings, reviewCount] = await Promise.all([
    Service.find({ provider: provider._id, isActive: true })
      .populate('category', 'name slug icon')
      .lean(),
    Review.find({ provider: provider._id })
      .populate('customer', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    req.user
      ? Booking.find({
          customer: req.user._id,
          provider: provider._id,
          status: BOOKING_STATUS.COMPLETED,
        })
          .select('_id')
          .lean()
      : [],
    Review.countDocuments({ provider: provider._id }),
  ]);

  // Which completed bookings already have reviews?
  let reviewableBookings = [];
  if (req.user && completedBookings.length) {
    const reviewed = await Review.find({
      booking: { $in: completedBookings.map((b) => b._id) },
    })
      .select('booking')
      .lean();
    const reviewedIds = new Set(reviewed.map((r) => String(r.booking)));
    reviewableBookings = completedBookings.filter((b) => !reviewedIds.has(String(b._id)));
  }

  res.render('providers/show', {
    title: provider.businessName,
    pageClass: 'provider-detail-page',
    provider,
    services,
    reviews,
    reviewCount,
    reviewableBookings,
  });
});

module.exports = { list, show, PAGE_SIZE };
