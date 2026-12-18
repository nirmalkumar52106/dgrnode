const jwt = require("jsonwebtoken");
const Student = require("../schemas/student");

const studentAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "jdbinfotech"
    );

    const student = await Student.findById(decoded.id).select("-password");

    if (!student) {
      return res.status(401).json({
        success: false,
        message: "Student not found",
      });
    }

    req.student = student;
    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

module.exports = studentAuth;