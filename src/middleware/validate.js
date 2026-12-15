const { validationResult } = require('express-validator');

// Use after express-validator chains. On failure: flash errors and redirect back.
function handleValidation(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array();
  errors.forEach((e) => req.flash('error', e.msg));

  const back = req.get('referer') || req.session.returnTo || '/';
  if (req.session) req.session.returnTo = null;
  return res.redirect(back);
}

module.exports = { handleValidation };
