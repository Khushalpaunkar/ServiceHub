const User = require('../models/User');
const { ROLES } = require('../utils/constants');

// Loads the logged-in user (if any) onto req.user and res.locals.currentUser.
async function attachUser(req, res, next) {
  res.locals.currentUser = null;
  res.locals.currentProvider = null;
  if (!req.session || !req.session.userId) return next();

  try {
    const user = await User.findById(req.session.userId);
    if (!user || !user.isActive) {
      req.session.userId = null;
      return next();
    }
    req.user = user;
    res.locals.currentUser = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  if (req.user) return next();
  req.flash('error', 'Please log in to continue.');
  const redirect = encodeURIComponent(req.originalUrl || '/');
  return res.redirect(`/auth/login?redirect=${redirect}`);
}

function requireGuest(req, res, next) {
  if (req.user) return res.redirect('/dashboard');
  return next();
}

function requireRole(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      req.flash('error', 'Please log in to continue.');
      const redirect = encodeURIComponent(req.originalUrl || '/');
      return res.redirect(`/auth/login?redirect=${redirect}`);
    }
    if (!roles.includes(req.user.role)) {
      return next(
        Object.assign(new Error('You do not have permission to access this page.'), {
          statusCode: 403,
        })
      );
    }
    return next();
  };
}

const requireCustomer = requireRole(ROLES.CUSTOMER);
const requireProvider = requireRole(ROLES.PROVIDER);
const requireAdmin = requireRole(ROLES.ADMIN);

module.exports = {
  attachUser,
  requireAuth,
  requireGuest,
  requireRole,
  requireCustomer,
  requireProvider,
  requireAdmin,
};
