function notFound(req, res, _next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}
function errorHandler(error, _req, res, _next) {
  console.error(error);
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: Object.values(error.errors).map(e => e.message).join(", ") });
  }
  if (error.code === 11000) return res.status(409).json({ message: "An account with this email already exists." });
  if (error.name === "CastError") return res.status(400).json({ message: "Invalid resource identifier." });
  if (error.name === "MulterError") return res.status(400).json({ message: error.message });
  res.status(error.statusCode || 500).json({ message: error.message || "Unexpected server error." });
}
module.exports = { notFound, errorHandler };
