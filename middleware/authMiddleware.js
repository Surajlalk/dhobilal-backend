const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ===============================
// VERIFY TOKEN
// ===============================
exports.protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token)
      return res.status(401).json({ message: "Not authorized, no token" });

    const decoded = jwt.verify(token, "dhobilal_secret");

    req.user = await User.findById(decoded.id).select("-password");

    next();

  } catch (error) {
    res.status(401).json({ message: "Not authorized, invalid token" });
  }
};

// ===============================
// ROLE AUTHORIZATION
// ===============================
exports.authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role ${req.user.role} not allowed to access this resource`
      });
    }
    next();
  };
};