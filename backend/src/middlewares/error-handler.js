export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  const statusCode = err.statusCode ?? 500;
  const message = statusCode >= 500 ? '服务暂时不可用，请稍后重试' : err.message ?? '请求处理失败';

  res.status(statusCode).json({
    message
  });
}
