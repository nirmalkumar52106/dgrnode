const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(403).json({
      success: false,
      message: "Admin access required"
    });
  }

  if (!["admin", "subadmin"].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized access"
    });
  }

  next();
};

const requireStaff = (req, res, next) => {
  if (!req.staff) {
    return res.status(403).json({
      success: false,
      message: "Staff access required"
    });
  }

  next();
};

module.exports = {
  requireAdmin,
  requireStaff
};