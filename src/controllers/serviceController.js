const Category = require('../models/Category');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const { APPROVAL_STATUS } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

const PAGE_SIZE = 9;

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buildServiceFilter(query) {
  const filter = { isActive: true };

  const providerFilter = { approvalStatus: APPROVAL_STATUS.APPROVED };
  if (query.locality) providerFilter.locality = query.locality;
  const providers = await ProviderProfile.find(providerFilter).select('_id').lean();
  filter.provider = { $in: providers.map((p) => p._id) };

  if (query.category) {
    const category = await Category.findOne({ slug: query.category }).lean();
    filter.category = category ? category._id : null;
  }

  if (query.q) {
    const rx = new RegExp(escapeRegex(query.q.trim()), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }

  return filter;
}

function sortMap(sort) {
  switch (sort) {
    case 'price_asc':
      return { price: 1 };
    case 'price_desc':
      return { price: -1 };
    case 'oldest':
      return { createdAt: 1 };
    default:
      return { createdAt: -1 };
  }
}

const list = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const sort = req.query.sort || 'newest';
  const filter = await buildServiceFilter(req.query);

  const [categories, total, services] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    Service.countDocuments(filter),
    Service.find(filter)
      .populate('category', 'name slug icon')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
      .sort(sortMap(sort))
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  res.render('services/index', {
    title: 'Browse services',
    pageClass: 'services-page',
    categories,
    services,
    filters: {
      q: req.query.q || '',
      category: req.query.category || '',
      locality: req.query.locality || '',
      sort,
    },
    pagination: { page, totalPages, total },
  });
});

const show = catchAsync(async (req, res, next) => {
  const service = await Service.findOne({ _id: req.params.id, isActive: true })
    .populate('category', 'name slug icon')
    .populate({
      path: 'provider',
      populate: { path: 'user', select: 'name isActive' },
    })
    .lean();

  if (!service || !service.provider || service.provider.approvalStatus !== APPROVAL_STATUS.APPROVED || !service.provider.user || service.provider.user.isActive === false) {
    return next(new AppError('Service not found or no longer available.', 404));
  }

  const relatedServices = await Service.find({
    category: service.category._id,
    _id: { $ne: service._id },
    isActive: true,
  })
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .limit(3)
    .lean();

  return res.render('services/show', {
    title: service.title,
    pageClass: 'service-detail-page',
    service,
    relatedServices,
  });
});

module.exports = { list, show, PAGE_SIZE };
