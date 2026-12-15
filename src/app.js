const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const methodOverride = require('method-override');
const flash = require('express-flash');
const expressLayouts = require('express-ejs-layouts');
const rateLimit = require('express-rate-limit').rateLimit;

const buildSession = require('./config/session');
const { attachUser, requireAuth } = require('./middleware/auth');
const csrfProtection = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/error');
const format = require('./utils/format');
const {
  BOOKING_STATUS_LABELS,
  ROLES,
  NAGPUR_LOCALITIES,
  PRICE_UNITS,
} = require('./utils/constants');

const authController = require('./controllers/authController');

const homeRoutes = require('./routes/homeRoutes');
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const providerRoutes = require('./routes/providerRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const customerRoutes = require('./routes/customerRoutes');
const providerDashboardRoutes = require('./routes/providerDashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');

function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  app.use(expressLayouts);
  app.set('layout', 'layouts/main');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: isProd ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  if (!isProd) {
    app.use(morgan('dev'));
  }

  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: isProd ? '7d' : 0 }));
  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(methodOverride('_method'));

  // Rate limiting: strict on auth, relaxed globally.
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many attempts. Please try again in a little while.',
  });
  app.use(globalLimiter);
  app.use(['/auth/login', '/auth/register'], authLimiter);

  buildSession(app);
  app.use(flash());
  app.use(attachUser);

  app.use((req, res, next) => {
    res.locals.currentPath = req.path;
    res.locals.currentUrl = req.originalUrl;
    res.locals.title = 'ServiceHub';
    res.locals.helpers = format;
    res.locals.format = format;
    Object.assign(res.locals, format);
    res.locals.statusLabels = BOOKING_STATUS_LABELS;
    res.locals.roles = ROLES;
    res.locals.localities = NAGPUR_LOCALITIES;
    res.locals.priceUnits = PRICE_UNITS;
    res.locals.query = { ...req.query };
    res.locals.year = new Date().getFullYear();
    next();
  });

  app.use(csrfProtection);

  app.get('/healthz', (req, res) => res.json({ status: 'ok' }));
  app.get('/dashboard', requireAuth, authController.dashboardRedirect);

  app.use('/', homeRoutes);
  app.use('/auth', authRoutes);
  app.use('/services', serviceRoutes);
  app.use('/providers', providerRoutes);
  app.use('/bookings', bookingRoutes);
  app.use('/customer', customerRoutes);
  app.use('/provider', providerDashboardRoutes);
  app.use('/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
