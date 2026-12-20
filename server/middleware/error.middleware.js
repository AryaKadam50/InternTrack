/**
 * Centralized error handler. Any error thrown in a route or downstream
 * middleware reaches here and is turned into a JSON response.
 */
export const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err.message);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
};

/**
 * Catches requests that matched no route and forwards a 404 to the
 * error handler so unknown endpoints return JSON, not HTML.
 */
export const notFoundHandler = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.status = 404;
  next(err);
};
