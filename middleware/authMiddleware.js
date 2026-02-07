// middlewares/authMiddleware.js
const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
  const token = req.cookies.token; // Get token from cookies
  
  if (!token) {
    return res.status(401).json({
      valid: false,
      message: "No token provided. Please log in.",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // Verify JWT
    req.user = decoded;
    next(); // Allow the route handler to proceed
  } catch (err) {
    return res.status(403).json({
      valid: false,
      message: "Invalid or expired token.",
    });
  }
};

//module.exports = verifyToken;

const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Admin access only",
    });
  }
  next();
};

//module.exports = isAdmin;
module.exports = { verifyToken, isAdmin };