
const jwt = require("jsonwebtoken");

const verifyCollege = (req, res, next) => {

  try {

    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "College login required"
      });
    }

    const decoded = jwt.verify(
      token,
      "trdyteryfgyehcvhdcbvydhyfg837e38gfdhcvkehjfkgedjhsv"
    );

    if (decoded.role !== "college") {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    req.collegeId = decoded.id;

    next();

  } catch (error) {

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });

  }
};

module.exports = verifyCollege;
