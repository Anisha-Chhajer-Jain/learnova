function notFound(req, res) {
  res.status(404).json({ message: "The requested API route was not found." });
}

function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;

  if (error.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  if (error.name === "ValidationError") {
    const message = Object.values(error.errors).map((item) => item.message).join(" ");
    return res.status(400).json({ message });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ message: "A request value has an invalid format." });
  }
  if (error.status && error.status < 500) {
    return res.status(error.status).json({ message: error.message });
  }
  if ([502, 503, 504].includes(error.status)) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error("CampusMate API request failed:", {
    method: req.method,
    path: req.path,
    error: error.message,
  });
  return res.status(500).json({ message: "CampusMate could not complete this request." });
}

module.exports = { errorHandler, notFound };
