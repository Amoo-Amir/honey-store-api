function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  const response = {
    status: "error",
    message: statusCode === 500 ? "Internal server error" : err.message,
  };

  if (err.details) {
    response.errors = err.details;
  }

  if (statusCode === 500) {
    console.error(err);
  }

  return res.status(statusCode).json(response);
}

module.exports = errorHandler;
