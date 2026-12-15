const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const { ROLES, APPROVAL_STATUS } = require('../utils/constants');
const catchAsync = require('../utils/catchAsync');

function getRegister(req, res) {
  res.render('auth/register', {
    title: 'Create your account',
    pageClass: 'auth-page',
    form: {},
    redirectTo: req.query.redirect || '',
  });
}

const postRegister = catchAsync(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    phone = '',
    locality = '',
    businessName = '',
  } = req.body;

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    req.flash('error', 'An account with that email already exists.');
    return res.redirect('/auth/register');
  }

  const chosenRole = role === ROLES.PROVIDER ? ROLES.PROVIDER : ROLES.CUSTOMER;

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: chosenRole,
    phone,
    locality,
  });

  if (chosenRole === ROLES.PROVIDER) {
    await ProviderProfile.create({
      user: user._id,
      businessName: businessName || name,
      locality: locality || 'Nagpur',
      approvalStatus: APPROVAL_STATUS.PENDING,
    });
    req.flash(
      'success',
      'Provider account created. Complete your profile — listings go live after admin approval.'
    );
    req.session.userId = String(user._id);
    return res.redirect('/provider/profile');
  }

  req.flash('success', `Welcome to ServiceHub, ${user.name.split(' ')[0]}!`);
  req.session.userId = String(user._id);
  return res.redirect('/dashboard');
});

function getLogin(req, res) {
  res.render('auth/login', {
    title: 'Log in',
    pageClass: 'auth-page',
    form: {},
    redirectTo: req.query.redirect || '',
  });
}

const postLogin = catchAsync(async (req, res) => {
  const { email, password, redirect } = req.body;
  const normalizedEmail = String(email).toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user || !user.isActive) {
    req.flash('error', 'Invalid email or password.');
    return res.redirect('/auth/login');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    req.flash('error', 'Invalid email or password.');
    return res.redirect('/auth/login');
  }

  req.session.userId = String(user._id);
  req.flash('success', `Welcome back, ${user.name.split(' ')[0]}!`);

  if (redirect && redirect.startsWith('/')) {
    return res.redirect(redirect);
  }
  return res.redirect('/dashboard');
});

function postLogout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('servicehub.sid');
    return res.redirect('/');
  });
}

function dashboardRedirect(req, res) {
  switch (req.user.role) {
    case ROLES.PROVIDER:
      return res.redirect('/provider');
    case ROLES.ADMIN:
      return res.redirect('/admin');
    default:
      return res.redirect('/customer');
  }
}

module.exports = {
  getRegister,
  postRegister,
  getLogin,
  postLogin,
  postLogout,
  dashboardRedirect,
};
