const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const College = require("../schemas/College");
const CollegeCoupon = require("../schemas/CollegeCoupon");
const CollegeAdmission = require("../schemas/CollegeAdmission");
const { Course } = require("../schemas/course");

const verifyAdminOrStaff = require("../middlewares/bothverify");
const verifyCollege = require("../middlewares/verifyCollege");

// ====================================
// HELPER: CALCULATE DISCOUNT
// ====================================

function calculateDiscount(price, type, value, maxDiscount) {
  let discount = 0;

  if (type === "percentage") {
    discount = (price * value) / 100;
  } else {
    discount = value;
  }

  if (maxDiscount && discount > maxDiscount) {
    discount = maxDiscount;
  }

  discount = Math.min(price, discount);

  return {
    discount: Math.round(discount * 100) / 100,
    finalFees: Math.round((price - discount) * 100) / 100
  };
}

// ====================================
// 1. CREATE COLLEGE - ADMIN
// ====================================

router.post("/admin/colleges", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admin can create colleges"
      });
    }

    const {
      collegeName,
      collegeCode,
      contactPerson,
      email,
      mobile,
      address,
      city,
      state,
      username,
      password
    } = req.body;

    if (!collegeName || !collegeCode || !username || !password || !email) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing"
      });
    }

    const existing = await College.findOne({
      $or: [
        { collegeCode: collegeCode.toUpperCase() },
        { username },
        { email: email.toLowerCase() }
      ]
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "College code, username or email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const college = await College.create({
      collegeName,
      collegeCode,
      contactPerson,
      email,
      mobile,
      address,
      city,
      state,
      username,
      password: hashedPassword
    });

    res.status(201).json({
      success: true,
      message: "College created successfully",
      college: {
        id: college._id,
        collegeName: college.collegeName,
        collegeCode: college.collegeCode,
        username: college.username
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ====================================
// 2. GET ALL COLLEGES - ADMIN
// ====================================

router.get("/admin/colleges", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const colleges = await College.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      colleges
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 3. COLLEGE LOGIN
// ====================================

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const college = await College.findOne({ username });

    if (!college) {
      return res.status(401).json({
        success: false,
        message: "Invalid login details"
      });
    }

    if (college.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Your account is blocked"
      });
    }

    const match = await bcrypt.compare(
      password,
      college.password
    );

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid login details"
      });
    }

    const token = jwt.sign(
      {
        id: college._id,
        role: "college"
      },
      "trdyteryfgyehcvhdcbvydhyfg837e38gfdhcvkehjfkgedjhsv",
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      token,
      college: {
        id: college._id,
        collegeName: college.collegeName,
        collegeCode: college.collegeCode,
        username: college.username
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 4. ADMIN - GET ALL COUPONS
// ====================================

router.get("/admin/coupons", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin can access coupons"
      });
    }

    const coupons = await CollegeCoupon.find()
      .populate("collegeId", "collegeName collegeCode")
      .populate({
        path: "courseId",
        model: Course,
        select: "title courceprice"
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: coupons.length,
      coupons
    });

  } catch (error) {
    console.error("Get Admin Coupons Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ====================================
// 5. COLLEGE PROFILE
// ====================================

router.get("/profile", verifyCollege, async (req, res) => {
  const college = await College.findById(req.collegeId)
    .select("-password");

  if (!college) {
    return res.status(404).json({
      success: false,
      message: "College not found"
    });
  }

  res.json({
    success: true,
    college
  });
});

// ====================================
// 6. GENERATE MULTIPLE COUPONS
// ADMIN ONLY
// ====================================

router.post("/admin/generate-coupons", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const {
      collegeId,
      courseId,
      discountType,
      discountValue,
      maxDiscount,
      quantity,
      expiresAt
    } = req.body;

    if (
      !collegeId ||
      !["percentage", "fixed"].includes(discountType) ||
      !Number.isInteger(Number(quantity)) ||
      quantity < 1 ||
      quantity > 1000 ||
      !Number.isFinite(Number(discountValue)) ||
      discountValue <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon details"
      });
    }

    const college = await College.findById(collegeId);

    if (!college || college.status !== "active") {
      return res.status(404).json({
        success: false,
        message: "Active college not found"
      });
    }

    if (
      discountType === "percentage" &&
      discountValue > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Percentage cannot exceed 100"
      });
    }

    if (
      maxDiscount !== undefined &&
      maxDiscount !== null &&
      (!Number.isFinite(Number(maxDiscount)) || Number(maxDiscount) <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid maximum discount"
      });
    }

    let courseName = "All Courses";

    if (courseId) {
      const course = await Course.findById(courseId);

      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found"
        });
      }

      courseName = course.title;
    }

    if (expiresAt && new Date(expiresAt) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Expiry must be in the future"
      });
    }

    const coupons = [];

    for (let i = 0; i < Number(quantity); i++) {
      coupons.push({
        couponCode: "JDB-" + crypto.randomBytes(6)
          .toString("hex")
          .toUpperCase(),

        collegeId,
        courseId: courseId || null,
        courseName,

        discountType,
        discountValue,
        maxDiscount: maxDiscount || null,

        expiresAt: expiresAt || null,
        status: "active"
      });
    }

    const created = await CollegeCoupon.insertMany(coupons);

    res.status(201).json({
      success: true,
      message: "Coupons generated successfully",
      total: created.length,
      coupons: created
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ====================================
// 7. COLLEGE - MY COUPONS
// ====================================

router.get("/my-coupons", verifyCollege, async (req, res) => {
  try {
    const coupons = await CollegeCoupon.find({
      collegeId: req.collegeId
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      coupons
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 8. GET PUBLIC COURSES
// ====================================

router.get("/public/courses", async (req, res) => {
  try {
    const courses = await Course.find({
      coursestatus: { $ne: "inactive" }
    }).select("title courceprice");

    res.json({
      success: true,
      courses
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 9. VALIDATE COUPON
// ====================================

router.get("/public/validate/:code", async (req, res) => {
  try {
    const coupon = await CollegeCoupon.findOne({
      couponCode: req.params.code.toUpperCase()
    });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Invalid coupon"
      });
    }

    if (coupon.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Coupon already used or unavailable"
      });
    }

    if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Coupon expired"
      });
    }

    res.json({
      success: true,
      message: "Coupon valid",
      coupon: {
        couponCode: coupon.couponCode,
        courseName: coupon.courseName,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 10. STUDENT REGISTRATION
// ====================================

router.post("/public/register", async (req, res) => {
  let claimedCoupon = null;

  try {
    const {
      couponCode,
      studentName,
      fatherName,
      motherName,
      email,
      mobile,
      parentMobile,
      dob,
      gender,
      address,
      qualification,
      passingYear,
      courseId
    } = req.body;

    if (
      !couponCode ||
      !studentName ||
      !email ||
      !mobile ||
      !courseId
    ) {
      return res.status(400).json({
        success: false,
        message: "Please complete all required fields"
      });
    }

    const course = await Course.findById(courseId);

    if (!course || course.coursestatus === "inactive") {
      return res.status(404).json({
        success: false,
        message: "Course unavailable"
      });
    }

    const price = Number(course.courceprice);

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid course fees"
      });
    }

    // Atomic coupon claim:
    // Only one request can claim this coupon.

    claimedCoupon = await CollegeCoupon.findOneAndUpdate(
      {
        couponCode: couponCode.toUpperCase(),
        status: "active",

        $and: [
          {
            $or: [
              { expiresAt: null },
              { expiresAt: { $gt: new Date() } }
            ]
          },
          {
            $or: [
              { courseId: null },
              { courseId: course._id }
            ]
          }
        ]
      },
      {
        $set: {
          status: "used",
          usedAt: new Date()
        }
      },
      {
        new: true
      }
    );

    if (!claimedCoupon) {
      return res.status(400).json({
        success: false,
        message: "Coupon invalid, expired, already used or not applicable"
      });
    }

    const { discount, finalFees } = calculateDiscount(
      price,
      claimedCoupon.discountType,
      claimedCoupon.discountValue,
      claimedCoupon.maxDiscount
    );

    const admission = await CollegeAdmission.create({
      collegeId: claimedCoupon.collegeId,
      couponId: claimedCoupon._id,
      couponCode: claimedCoupon.couponCode,

      studentName,
      fatherName,
      motherName,
      email,
      mobile,
      parentMobile,
      dob,
      gender,
      address,
      qualification,
      passingYear,

      courseId: course._id,
      courseName: course.title,

      originalFees: price,
      discountType: claimedCoupon.discountType,
      discountValue: claimedCoupon.discountValue,
      discountAmount: discount,
      finalFees
    });

    await CollegeCoupon.updateOne(
      { _id: claimedCoupon._id },
      {
        $set: {
          usedByLead: admission._id
        }
      }
    );

    res.status(201).json({
      success: true,
      message: "Registration submitted successfully",
      admission: {
        id: admission._id,
        studentName: admission.studentName,
        courseName: admission.courseName,
        originalFees: price,
        discount,
        finalFees
      }
    });

  } catch (error) {
    // Release coupon if registration could not be saved.

    if (claimedCoupon) {
      await CollegeCoupon.updateOne(
        {
          _id: claimedCoupon._id,
          status: "used",
          usedByLead: null
        },
        {
          $set: {
            status: "active",
            usedAt: null
          }
        }
      ).catch(console.error);
    }

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ====================================
// 11. COLLEGE STUDENT REGISTRATIONS
// ====================================

router.get("/my-students", verifyCollege, async (req, res) => {
  try {
    const students = await CollegeAdmission.find({
      collegeId: req.collegeId
    })
      .populate({
        path: "courseId",
        model: Course,
        select: "title courceprice"
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      total: students.length,
      students
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 12. COLLEGE DASHBOARD STATS
// ====================================

router.get("/dashboard", verifyCollege, async (req, res) => {
  try {
    const [total, used, unused, admissions] = await Promise.all([
      CollegeCoupon.countDocuments({
        collegeId: req.collegeId
      }),

      CollegeCoupon.countDocuments({
        collegeId: req.collegeId,
        status: "used"
      }),

      CollegeCoupon.countDocuments({
        collegeId: req.collegeId,
        status: "active",
        $or: [
          { expiresAt: null },
          { expiresAt: { $gt: new Date() } }
        ]
      }),

      CollegeAdmission.countDocuments({
        collegeId: req.collegeId
      })
    ]);

    res.json({
      success: true,
      stats: {
        totalCoupons: total,
        usedCoupons: used,
        availableCoupons: unused,
        totalRegistrations: admissions
      }
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 13. ADMIN - ALL ADMISSIONS
// ====================================

router.get("/admin/admissions", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    const admissions = await CollegeAdmission.find()
      .populate("collegeId", "collegeName collegeCode")
      .populate({
        path: "courseId",
        model: Course,
        select: "title courceprice"
      })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      total: admissions.length,
      admissions
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

// ====================================
// 13. ADMIN - UPDATE ADMISSION STATUS
// ====================================

router.patch(
  "/admin/admissions/:id/status",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      // Only admin can update admission status
      if (req.user.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Access denied"
        });
      }

      const { status } = req.body;

      const allowedStatuses = [
        "New",
        "Contacted",
        "Interested",
        "Admitted",
        "Rejected"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid admission status"
        });
      }

      const admission = await CollegeAdmission.findByIdAndUpdate(
        req.params.id,
        { $set: { status } },
        {
          new: true,
          runValidators: true
        }
      );

      if (!admission) {
        return res.status(404).json({
          success: false,
          message: "Admission record not found"
        });
      }

      return res.status(200).json({
        success: true,
        message: "Admission status updated successfully",
        admission
      });

    } catch (error) {
      console.error("Admission status update error:", error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

module.exports = router;