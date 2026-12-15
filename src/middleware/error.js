function notFound(req, res) {
  res.status(404).render('errors/404', {
    title: 'Page not found',
    pageClass: 'error-page',
  });
}

// Centralized error handler. Keeps stack out of responses.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || (err.name === 'ValidationError' ? 400 : 500);
  let message = err.message || 'Something went wrong.';

  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'The requested resource was not found.';
  }

  if (statusCode >= 500) {
    // eslint-disable-next-line no-console
    console.error(err);
  }

  // If this was a validation-style operational error from a form POST,
  // send the user back with a flash instead of a full error page.
  const wantsHtml = req.accepts('html');

  if (wantsHtml) {
    if (statusCode === 403) {
      return res.status(403).render('errors/403', {
        title: 'Access denied',
        pageClass: 'error-page',
        message,
      });
    }
    return res.status(statusCode).render('errors/500', {
      title: 'Something went wrong',
      pageClass: 'error-page',
      message: statusCode >= 500 ? 'An unexpected error occurred. Please try again.' : message,
    });
  }

  return res.status(statusCode).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
