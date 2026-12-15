const crypto = require('crypto');

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Lightweight session-based CSRF protection (no extra dependency).
function csrfProtection(req, res, next) {
  if (!req.session) return next();

  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;

  if (SAFE_METHODS.has(req.method)) return next();

  const tokenFromBody = req.body && req.body._csrf;
  const tokenFromHeader = req.get('x-csrf-token');
  const provided = tokenFromBody || tokenFromHeader;

  if (!provided || provided !== req.session.csrfToken) {
    const err = new Error('Invalid or expired form token. Please refresh and try again.');
    err.statusCode = 403;
    return next(err);
  }
  return next();
}

module.exports = csrfProtection;
