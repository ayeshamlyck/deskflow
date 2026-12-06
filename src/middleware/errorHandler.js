const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
}

function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let code = err.code;
  let message = err.message;

  if (err.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    message = 'A record with this value already exists';
  }

  if (typeof code !== 'string') code = status === 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST';
  if (status === 500) {
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({ error: { code, message, details: err.details || [] } });
}

module.exports = { notFound, errorHandler };