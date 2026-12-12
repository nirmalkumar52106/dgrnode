// const express = require("express");
// const router = express.Router();

// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");
// const crypto = require("crypto");

// const College = require("../schemas/College");
// const CollegeCoupon = require("../schemas/CollegeCoupon");
// const CollegeAdmission = require("../schemas/CollegeAdmission");
// const { Course } = require("../schemas/course");

// const verifyAdminOrStaff = require("../middlewares/bothverify");
// const verifyCollege = require("../middlewares/verifyCollege");

// // ====================================
// // HELPER: CALCULATE DISCOUNT
// // ====================================

// function calculateDiscount(price, type, value, maxDiscount) {
//   let discount = 0;

//   if (type === "percentage") {
//     discount = (price * value) / 100;
//   } else {
//     discount = value;
//   }

//   if (maxDiscount && discount > maxDiscount) {
//     discount = maxDiscount;
//   }

//   discount = Math.min(price, discount);

//   return {
//     discount: Math.round(discount * 100) / 100,
//     finalFees: Math.round((price - discount) * 100) / 100
//   };
// }

// // ====================================
// // 1. CREATE COLLEGE - ADMIN
// // ====================================

// router.post("/admin/colleges", verifyAdminOrStaff, async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res.status(403).json({
//         success: false,
//         message: "Only admin can create colleges"
//       });
//     }

//     const {
//       collegeName,
//       collegeCode,
//       contactPerson,
//       email,
//       mobile,
//       address,
//       city,
//       state,
//       username,
//       password
//     } = req.body;

//     if (!collegeName || !collegeCode || !username || !password || !email) {
//       return res.status(400).json({
//         success: false,
//         message: "Required fields missing"
//       });
//     }

//     const existing = await College.findOne({
//       $or: [
//         { collegeCode: collegeCode.toUpperCase() },
//         { username },
//         { email: email.toLowerCase() }
//       ]
//     });

//     if (existing) {
//       return res.status(400).json({
//         success: false,
//         message: "College code, username or email already exists"
//       });
//     }

//     const hashedPassword = await bcrypt.hash(password, 12);

//     const college = await College.create({
//       collegeName,
//       collegeCode,
//       contactPerson,
//       email,
//       mobile,
//       address,
//       city,
//       state,
//       username,
//       password: hashedPassword
//     });

//     res.status(201).json({
//       success: true,
//       message: "College created successfully",
//       college: {
//         id: college._id,
//         collegeName: college.collegeName,
//         collegeCode: college.collegeCode,
//         username: college.username
//       }
//     });

//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 2. GET ALL COLLEGES - ADMIN
// // ====================================

// router.get("/admin/colleges", verifyAdminOrStaff, async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res.status(403).json({
//         message: "Access denied"
//       });
//     }

//     const colleges = await College.find()
//       .select("-password")
//       .sort({ createdAt: -1 });

//     res.json({
//       success: true,
//       colleges
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 3. COLLEGE LOGIN
// // ====================================

// router.post("/login", async (req, res) => {
//   try {
//     const { username, password } = req.body;

//     const college = await College.findOne({ username });

//     if (!college) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid login details"
//       });
//     }

//     if (college.status !== "active") {
//       return res.status(403).json({
//         success: false,
//         message: "Your account is blocked"
//       });
//     }

//     const match = await bcrypt.compare(
//       password,
//       college.password
//     );

//     if (!match) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid login details"
//       });
//     }

//     const token = jwt.sign(
//       {
//         id: college._id,
//         role: "college"
//       },
//       "trdyteryfgyehcvhdcbvydhyfg837e38gfdhcvkehjfkgedjhsv",
//       { expiresIn: "7d" }
//     );

//     res.json({
//       success: true,
//       token,
//       college: {
//         id: college._id,
//         collegeName: college.collegeName,
//         collegeCode: college.collegeCode,
//         username: college.username
//       }
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 4. ADMIN - GET ALL COUPONS
// // ====================================

// router.get("/admin/coupons", verifyAdminOrStaff, async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res.status(403).json({
//         success: false,
//         message: "Only Super Admin can access coupons"
//       });
//     }

//     const coupons = await CollegeCoupon.find()
//       .populate("collegeId", "collegeName collegeCode")
//       .populate({
//         path: "courseId",
//         model: Course,
//         select: "title courceprice"
//       })
//       .sort({ createdAt: -1 });

//     res.status(200).json({
//       success: true,
//       total: coupons.length,
//       coupons
//     });

//   } catch (error) {
//     console.error("Get Admin Coupons Error:", error);

//     res.status(500).json({
//       success: false,
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 5. COLLEGE PROFILE
// // ====================================

// router.get("/profile", verifyCollege, async (req, res) => {
//   const college = await College.findById(req.collegeId)
//     .select("-password");

//   if (!college) {
//     return res.status(404).json({
//       success: false,
//       message: "College not found"
//     });
//   }

//   res.json({
//     success: true,
//     college
//   });
// });

// // ====================================
// // 6. GENERATE MULTIPLE COUPONS
// // ADMIN ONLY
// // ====================================

// router.post("/admin/generate-coupons", verifyAdminOrStaff, async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res.status(403).json({
//         message: "Access denied"
//       });
//     }

//     const {
//       collegeId,
//       courseId,
//       discountType,
//       discountValue,
//       maxDiscount,
//       quantity,
//       expiresAt
//     } = req.body;

//     if (
//       !collegeId ||
//       !["percentage", "fixed"].includes(discountType) ||
//       !Number.isInteger(Number(quantity)) ||
//       quantity < 1 ||
//       quantity > 1000 ||
//       !Number.isFinite(Number(discountValue)) ||
//       discountValue <= 0
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid coupon details"
//       });
//     }

//     const college = await College.findById(collegeId);

//     if (!college || college.status !== "active") {
//       return res.status(404).json({
//         success: false,
//         message: "Active college not found"
//       });
//     }

//     if (
//       discountType === "percentage" &&
//       discountValue > 100
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Percentage cannot exceed 100"
//       });
//     }

//     if (
//       maxDiscount !== undefined &&
//       maxDiscount !== null &&
//       (!Number.isFinite(Number(maxDiscount)) || Number(maxDiscount) <= 0)
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid maximum discount"
//       });
//     }

//     let courseName = "All Courses";

//     if (courseId) {
//       const course = await Course.findById(courseId);

//       if (!course) {
//         return res.status(404).json({
//           success: false,
//           message: "Course not found"
//         });
//       }

//       courseName = course.title;
//     }

//     if (expiresAt && new Date(expiresAt) <= new Date()) {
//       return res.status(400).json({
//         success: false,
//         message: "Expiry must be in the future"
//       });
//     }

//     const coupons = [];

//     for (let i = 0; i < Number(quantity); i++) {
//       coupons.push({
//         couponCode: "JDB-" + crypto.randomBytes(6)
//           .toString("hex")
//           .toUpperCase(),

//         collegeId,
//         courseId: courseId || null,
//         courseName,

//         discountType,
//         discountValue,
//         maxDiscount: maxDiscount || null,

//         expiresAt: expiresAt || null,
//         status: "active"
//       });
//     }

//     const created = await CollegeCoupon.insertMany(coupons);

//     res.status(201).json({
//       success: true,
//       message: "Coupons generated successfully",
//       total: created.length,
//       coupons: created
//     });

//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 7. COLLEGE - MY COUPONS
// // ====================================

// router.get("/my-coupons", verifyCollege, async (req, res) => {
//   try {
//     const coupons = await CollegeCoupon.find({
//       collegeId: req.collegeId
//     }).sort({ createdAt: -1 });

//     res.json({
//       success: true,
//       coupons
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 8. GET PUBLIC COURSES
// // ====================================

// router.get("/public/courses", async (req, res) => {
//   try {
//     const courses = await Course.find({
//       coursestatus: { $ne: "inactive" }
//     }).select("title courceprice");

//     res.json({
//       success: true,
//       courses
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 9. VALIDATE COUPON
// // ====================================

// router.get("/public/validate/:code", async (req, res) => {
//   try {
//     const coupon = await CollegeCoupon.findOne({
//       couponCode: req.params.code.toUpperCase()
//     });

//     if (!coupon) {
//       return res.status(404).json({
//         success: false,
//         message: "Invalid coupon"
//       });
//     }

//     if (coupon.status !== "active") {
//       return res.status(400).json({
//         success: false,
//         message: "Coupon already used or unavailable"
//       });
//     }

//     if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
//       return res.status(400).json({
//         success: false,
//         message: "Coupon expired"
//       });
//     }

//     res.json({
//       success: true,
//       message: "Coupon valid",
//       coupon: {
//         couponCode: coupon.couponCode,
//         courseName: coupon.courseName,
//         discountType: coupon.discountType,
//         discountValue: coupon.discountValue
//       }
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 10. STUDENT REGISTRATION
// // ====================================

// router.post("/public/register", async (req, res) => {
//   let claimedCoupon = null;

//   try {
//     const {
//       couponCode,
//       studentName,
//       fatherName,
//       motherName,
//       email,
//       mobile,
//       parentMobile,
//       dob,
//       gender,
//       address,
//       qualification,
//       passingYear,
//       courseId
//     } = req.body;

//     if (
//       !couponCode ||
//       !studentName ||
//       !email ||
//       !mobile ||
//       !courseId
//     ) {
//       return res.status(400).json({
//         success: false,
//         message: "Please complete all required fields"
//       });
//     }

//     const course = await Course.findById(courseId);

//     if (!course || course.coursestatus === "inactive") {
//       return res.status(404).json({
//         success: false,
//         message: "Course unavailable"
//       });
//     }

//     const price = Number(course.courceprice);

//     if (!Number.isFinite(price) || price < 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid course fees"
//       });
//     }

//     // Atomic coupon claim:
//     // Only one request can claim this coupon.

//     claimedCoupon = await CollegeCoupon.findOneAndUpdate(
//       {
//         couponCode: couponCode.toUpperCase(),
//         status: "active",

//         $and: [
//           {
//             $or: [
//               { expiresAt: null },
//               { expiresAt: { $gt: new Date() } }
//             ]
//           },
//           {
//             $or: [
//               { courseId: null },
//               { courseId: course._id }
//             ]
//           }
//         ]
//       },
//       {
//         $set: {
//           status: "used",
//           usedAt: new Date()
//         }
//       },
//       {
//         new: true
//       }
//     );

//     if (!claimedCoupon) {
//       return res.status(400).json({
//         success: false,
//         message: "Coupon invalid, expired, already used or not applicable"
//       });
//     }

//     const { discount, finalFees } = calculateDiscount(
//       price,
//       claimedCoupon.discountType,
//       claimedCoupon.discountValue,
//       claimedCoupon.maxDiscount
//     );

//     const admission = await CollegeAdmission.create({
//       collegeId: claimedCoupon.collegeId,
//       couponId: claimedCoupon._id,
//       couponCode: claimedCoupon.couponCode,

//       studentName,
//       fatherName,
//       motherName,
//       email,
//       mobile,
//       parentMobile,
//       dob,
//       gender,
//       address,
//       qualification,
//       passingYear,

//       courseId: course._id,
//       courseName: course.title,

//       originalFees: price,
//       discountType: claimedCoupon.discountType,
//       discountValue: claimedCoupon.discountValue,
//       discountAmount: discount,
//       finalFees
//     });

//     await CollegeCoupon.updateOne(
//       { _id: claimedCoupon._id },
//       {
//         $set: {
//           usedByLead: admission._id
//         }
//       }
//     );

//     res.status(201).json({
//       success: true,
//       message: "Registration submitted successfully",
//       admission: {
//         id: admission._id,
//         studentName: admission.studentName,
//         courseName: admission.courseName,
//         originalFees: price,
//         discount,
//         finalFees
//       }
//     });

//   } catch (error) {
//     // Release coupon if registration could not be saved.

//     if (claimedCoupon) {
//       await CollegeCoupon.updateOne(
//         {
//           _id: claimedCoupon._id,
//           status: "used",
//           usedByLead: null
//         },
//         {
//           $set: {
//             status: "active",
//             usedAt: null
//           }
//         }
//       ).catch(console.error);
//     }

//     res.status(500).json({
//       success: false,
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 11. COLLEGE STUDENT REGISTRATIONS
// // ====================================

// router.get("/my-students", verifyCollege, async (req, res) => {
//   try {
//     const students = await CollegeAdmission.find({
//       collegeId: req.collegeId
//     })
//       .populate({
//         path: "courseId",
//         model: Course,
//         select: "title courceprice"
//       })
//       .sort({ createdAt: -1 });

//     res.json({
//       success: true,
//       total: students.length,
//       students
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 12. COLLEGE DASHBOARD STATS
// // ====================================

// router.get("/dashboard", verifyCollege, async (req, res) => {
//   try {
//     const [total, used, unused, admissions] = await Promise.all([
//       CollegeCoupon.countDocuments({
//         collegeId: req.collegeId
//       }),

//       CollegeCoupon.countDocuments({
//         collegeId: req.collegeId,
//         status: "used"
//       }),

//       CollegeCoupon.countDocuments({
//         collegeId: req.collegeId,
//         status: "active",
//         $or: [
//           { expiresAt: null },
//           { expiresAt: { $gt: new Date() } }
//         ]
//       }),

//       CollegeAdmission.countDocuments({
//         collegeId: req.collegeId
//       })
//     ]);

//     res.json({
//       success: true,
//       stats: {
//         totalCoupons: total,
//         usedCoupons: used,
//         availableCoupons: unused,
//         totalRegistrations: admissions
//       }
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 13. ADMIN - ALL ADMISSIONS
// // ====================================

// router.get("/admin/admissions", verifyAdminOrStaff, async (req, res) => {
//   try {
//     if (req.user.role !== "admin") {
//       return res.status(403).json({
//         message: "Access denied"
//       });
//     }

//     const admissions = await CollegeAdmission.find()
//       .populate("collegeId", "collegeName collegeCode")
//       .populate({
//         path: "courseId",
//         model: Course,
//         select: "title courceprice"
//       })
//       .sort({ createdAt: -1 });

//     res.json({
//       success: true,
//       total: admissions.length,
//       admissions
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// });

// // ====================================
// // 13. ADMIN - UPDATE ADMISSION STATUS
// // ====================================

// router.patch(
//   "/admin/admissions/:id/status",
//   verifyAdminOrStaff,
//   async (req, res) => {
//     try {
//       // Only admin can update admission status
//       if (req.user.role !== "admin") {
//         return res.status(403).json({
//           success: false,
//           message: "Access denied"
//         });
//       }

//       const { status } = req.body;

//       const allowedStatuses = [
//         "New",
//         "Contacted",
//         "Interested",
//         "Admitted",
//         "Rejected"
//       ];

//       if (!allowedStatuses.includes(status)) {
//         return res.status(400).json({
//           success: false,
//           message: "Invalid admission status"
//         });
//       }

//       const admission = await CollegeAdmission.findByIdAndUpdate(
//         req.params.id,
//         { $set: { status } },
//         {
//           new: true,
//           runValidators: true
//         }
//       );

//       if (!admission) {
//         return res.status(404).json({
//           success: false,
//           message: "Admission record not found"
//         });
//       }

//       return res.status(200).json({
//         success: true,
//         message: "Admission status updated successfully",
//         admission
//       });

//     } catch (error) {
//       console.error("Admission status update error:", error);

//       return res.status(500).json({
//         success: false,
//         message: error.message
//       });
//     }
//   }
// );

// module.exports = router;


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
  try {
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

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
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

    // Atomically claim coupon.
    // A disabled or used coupon cannot be claimed.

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
        message: "Coupon is invalid, expired or already used"
      });
    }

    if (
      claimedCoupon.courseId &&
      claimedCoupon.courseId.toString() !== courseId.toString()
    ) {
      await CollegeCoupon.findByIdAndUpdate(claimedCoupon._id, {
        $set: { status: "active" },
        $unset: { usedAt: 1 }
      });

      return res.status(400).json({
        success: false,
        message: "This coupon is not valid for the selected course"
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
      dob: dob || null,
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
      finalFees,

      status: "New"
    });

    claimedCoupon.usedByLead = admission._id;
    await claimedCoupon.save();

    res.status(201).json({
      success: true,
      message: "Registration submitted successfully",
      admission
    });

  } catch (error) {
    // Release coupon if registration fails after claiming it.

    if (claimedCoupon) {
      await CollegeCoupon.findByIdAndUpdate(
        claimedCoupon._id,
        {
          $set: {
            status: "active",
            usedByLead: null
          },
          $unset: {
            usedAt: 1
          }
        }
      );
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
      success: false,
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
      success: false,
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
        success: false,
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
      success: false,
      message: error.message
    });
  }
});

// ====================================
// 14. ADMIN - UPDATE ADMISSION STATUS
// ====================================

router.patch(
  "/admin/admissions/:id/status",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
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

      res.json({
        success: true,
        message: "Admission status updated successfully",
        admission
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);



// ====================================
// 15. SUPER ADMIN CRUD MANAGEMENT
// ====================================

function requireSuperAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Only Super Admin can perform this action"
    });
  }

  next();
}

// ====================================
// 16. EDIT COLLEGE
// ====================================

router.put(
  "/admin/colleges/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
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

      const college = await College.findById(req.params.id);

      if (!college) {
        return res.status(404).json({
          success: false,
          message: "College not found"
        });
      }

      const updates = {};

      if (collegeName !== undefined) updates.collegeName = String(collegeName).trim();
      if (collegeCode !== undefined) updates.collegeCode = String(collegeCode).trim().toUpperCase();
      if (contactPerson !== undefined) updates.contactPerson = contactPerson;
      if (email !== undefined) updates.email = String(email).trim().toLowerCase();
      if (mobile !== undefined) updates.mobile = mobile;
      if (address !== undefined) updates.address = address;
      if (city !== undefined) updates.city = city;
      if (state !== undefined) updates.state = state;
      if (username !== undefined) updates.username = String(username).trim();

      if (password) {
        if (String(password).length < 8) {
          return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters"
          });
        }

        updates.password = await bcrypt.hash(password, 12);
      }

      const duplicateChecks = [];

      if (updates.collegeCode) duplicateChecks.push({ collegeCode: updates.collegeCode });
      if (updates.username) duplicateChecks.push({ username: updates.username });
      if (updates.email) duplicateChecks.push({ email: updates.email });

      if (duplicateChecks.length) {
        const duplicate = await College.findOne({
          _id: { $ne: college._id },
          $or: duplicateChecks
        });

        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: "College code, username or email is already in use"
          });
        }
      }

      Object.assign(college, updates);
      await college.save();

      const safeCollege = college.toObject();
      delete safeCollege.password;

      res.json({
        success: true,
        message: "College updated successfully",
        college: safeCollege
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 17. BLOCK / UNBLOCK COLLEGE
// ====================================

router.patch(
  "/admin/colleges/:id/status",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["active", "blocked"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be active or blocked"
        });
      }

      const college = await College.findByIdAndUpdate(
        req.params.id,
        { $set: { status } },
        { new: true, runValidators: true }
      ).select("-password");

      if (!college) {
        return res.status(404).json({
          success: false,
          message: "College not found"
        });
      }

      res.json({
        success: true,
        message: `College ${status === "active" ? "unblocked" : "blocked"} successfully`,
        college
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 18. DELETE COLLEGE
// ====================================

router.delete(
  "/admin/colleges/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const college = await College.findById(req.params.id);

      if (!college) {
        return res.status(404).json({
          success: false,
          message: "College not found"
        });
      }

      const [couponCount, admissionCount] = await Promise.all([
        CollegeCoupon.countDocuments({ collegeId: college._id }),
        CollegeAdmission.countDocuments({ collegeId: college._id })
      ]);

      if (couponCount || admissionCount) {
        return res.status(409).json({
          success: false,
          message: `This college has ${couponCount} coupon(s) and ${admissionCount} admission record(s). Block it instead of deleting so history remains safe.`
        });
      }

      await college.deleteOne();

      res.json({
        success: true,
        message: "College deleted successfully"
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 19. EDIT COUPON
// ====================================

router.put(
  "/admin/coupons/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const coupon = await CollegeCoupon.findById(req.params.id);

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Coupon not found"
        });
      }

      if (coupon.status === "used" || coupon.usedByLead) {
        return res.status(409).json({
          success: false,
          message: "Redeemed coupons cannot be edited"
        });
      }

      const {
        couponCode,
        collegeId,
        courseId,
        discountType,
        discountValue,
        maxDiscount,
        expiresAt
      } = req.body;

      if (
        discountType !== undefined &&
        !["percentage", "fixed"].includes(discountType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount type"
        });
      }

      const nextType = discountType ?? coupon.discountType;

      const nextValue =
        discountValue === undefined
          ? coupon.discountValue
          : Number(discountValue);

      if (
        !Number.isFinite(nextValue) ||
        nextValue < 1 ||
        (nextType === "percentage" && nextValue > 100)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount value"
        });
      }

      if (collegeId !== undefined) {
        const college = await College.findById(collegeId);

        if (!college || college.status !== "active") {
          return res.status(400).json({
            success: false,
            message: "Please select an active college"
          });
        }

        coupon.collegeId = college._id;
      }

      if (courseId !== undefined) {
        if (courseId) {
          const course = await Course.findById(courseId);

          if (!course) {
            return res.status(404).json({
              success: false,
              message: "Course not found"
            });
          }

          coupon.courseId = course._id;
          coupon.courseName = course.title;

        } else {
          coupon.courseId = null;
          coupon.courseName = "All Courses";
        }
      }

      if (couponCode !== undefined) {
        const normalized = String(couponCode).trim().toUpperCase();

        if (!normalized) {
          return res.status(400).json({
            success: false,
            message: "Coupon code cannot be empty"
          });
        }

        const duplicate = await CollegeCoupon.findOne({
          couponCode: normalized,
          _id: { $ne: coupon._id }
        });

        if (duplicate) {
          return res.status(409).json({
            success: false,
            message: "Coupon code already exists"
          });
        }

        coupon.couponCode = normalized;
      }

      coupon.discountType = nextType;
      coupon.discountValue = nextValue;

      if (maxDiscount !== undefined) {
        coupon.maxDiscount =
          maxDiscount === "" || maxDiscount === null
            ? null
            : Number(maxDiscount);
      }

      if (expiresAt !== undefined) {
        const expiry = expiresAt ? new Date(expiresAt) : null;

        if (expiry && Number.isNaN(expiry.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid expiry date"
          });
        }

        coupon.expiresAt = expiry;
      }

      await coupon.save();

      res.json({
        success: true,
        message: "Coupon updated successfully",
        coupon
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 20. ENABLE / DISABLE COUPON
// ====================================

router.patch(
  "/admin/coupons/:id/status",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["active", "disabled"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status must be active or disabled"
        });
      }

      const coupon = await CollegeCoupon.findById(req.params.id);

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Coupon not found"
        });
      }

      if (coupon.status === "used" || coupon.usedByLead) {
        return res.status(409).json({
          success: false,
          message: "Redeemed coupon cannot be enabled or disabled"
        });
      }

      if (
        status === "active" &&
        coupon.expiresAt &&
        coupon.expiresAt <= new Date()
      ) {
        return res.status(400).json({
          success: false,
          message: "Expired coupon cannot be enabled. Edit its expiry date first."
        });
      }

      coupon.status = status;
      await coupon.save();

      res.json({
        success: true,
        message: `Coupon ${status === "active" ? "enabled" : "disabled"} successfully`,
        coupon
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 21. DELETE COUPON
// ====================================

router.delete(
  "/admin/coupons/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const coupon = await CollegeCoupon.findById(req.params.id);

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Coupon not found"
        });
      }

      if (coupon.status === "used" || coupon.usedByLead) {
        return res.status(409).json({
          success: false,
          message: "Redeemed coupon cannot be deleted because it is linked to a student admission"
        });
      }

      await coupon.deleteOne();

      res.json({
        success: true,
        message: "Coupon deleted successfully"
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 22. EDIT STUDENT ADMISSION
// ====================================

router.put(
  "/admin/admissions/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const admission = await CollegeAdmission.findById(req.params.id);

      if (!admission) {
        return res.status(404).json({
          success: false,
          message: "Admission record not found"
        });
      }

      const allowed = [
        "studentName",
        "fatherName",
        "motherName",
        "email",
        "mobile",
        "parentMobile",
        "dob",
        "gender",
        "address",
        "qualification",
        "passingYear",
        "status"
      ];

      for (const key of allowed) {
        if (req.body[key] !== undefined) {
          admission[key] =
            key === "dob" && req.body[key] === ""
              ? null
              : req.body[key];
        }
      }

      const allowedStatuses = [
        "New",
        "Contacted",
        "Interested",
        "Admitted",
        "Rejected"
      ];

      if (
        req.body.status !== undefined &&
        !allowedStatuses.includes(req.body.status)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid admission status"
        });
      }

      await admission.save();

      res.json({
        success: true,
        message: "Student admission updated successfully",
        admission
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// ====================================
// 23. DELETE STUDENT ADMISSION
// ====================================

router.delete(
  "/admin/admissions/:id",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const admission = await CollegeAdmission.findById(req.params.id);

      if (!admission) {
        return res.status(404).json({
          success: false,
          message: "Admission record not found"
        });
      }

      const coupon = await CollegeCoupon.findById(admission.couponId);

      await admission.deleteOne();

      if (
        coupon &&
        String(coupon.usedByLead || "") === String(admission._id)
      ) {
        const expired =
          coupon.expiresAt && coupon.expiresAt <= new Date();

        coupon.status = expired ? "expired" : "active";
        coupon.usedAt = null;
        coupon.usedByLead = null;

        await coupon.save();
      }

      res.json({
        success: true,
        message: "Admission deleted. Its coupon was released if it is still valid."
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);


// PERMANENT DELETE COLLEGE + ALL LINKED COUPONS AND ADMISSIONS
router.delete(
  "/admin/colleges/:id/permanent",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const college = await College.findById(req.params.id);

      if (!college) {
        return res.status(404).json({
          success: false,
          message: "College not found"
        });
      }

      // Require exact college code confirmation
      const confirmation = String(req.body.confirmation || "")
        .trim()
        .toUpperCase();

      if (confirmation !== String(college.collegeCode).trim().toUpperCase()) {
        return res.status(400).json({
          success: false,
          message: "College code confirmation does not match"
        });
      }

      // Count linked records before deletion
      const [couponCount, admissionCount] = await Promise.all([
        CollegeCoupon.countDocuments({ collegeId: college._id }),
        CollegeAdmission.countDocuments({ collegeId: college._id })
      ]);

      // Delete linked admissions first, then coupons
      await CollegeAdmission.deleteMany({
        collegeId: college._id
      });

      await CollegeCoupon.deleteMany({
        collegeId: college._id
      });

      // Delete college last
      await College.deleteOne({
        _id: college._id
      });

      return res.status(200).json({
        success: true,
        message: "College and all linked records permanently deleted",
        deleted: {
          college: 1,
          coupons: couponCount,
          admissions: admissionCount
        }
      });

    } catch (error) {
      console.error("Permanent college delete error:", error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);



// ====================================
// BULK EDIT COUPONS
// ====================================
router.patch(
  "/admin/coupons/bulk-update",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { ids, updates } = req.body;

      if (!Array.isArray(ids) || !ids.length) {
        return res.status(400).json({
          success: false,
          message: "Please select coupons first"
        });
      }

      if (ids.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Maximum 1000 coupons can be updated at once"
        });
      }

      if (!updates || typeof updates !== "object") {
        return res.status(400).json({
          success: false,
          message: "Update details are required"
        });
      }

      const allowed = [
        "discountType",
        "discountValue",
        "maxDiscount",
        "expiresAt",
        "courseId",
        "collegeId"
      ];

      const updateData = {};

      for (const key of allowed) {
        if (updates[key] !== undefined) {
          updateData[key] = updates[key];
        }
      }

      if (!Object.keys(updateData).length) {
        return res.status(400).json({
          success: false,
          message: "No valid fields provided for update"
        });
      }

      if (updateData.discountType !== undefined &&
          !["percentage", "fixed"].includes(updateData.discountType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount type"
        });
      }

      if (updateData.discountValue !== undefined) {
        const value = Number(updateData.discountValue);

        if (
          !Number.isFinite(value) ||
          value < 1 ||
          (updateData.discountType === "percentage" && value > 100)
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid discount value"
          });
        }

        updateData.discountValue = value;
      }

      if (updateData.maxDiscount !== undefined) {
        if (
          updateData.maxDiscount === null ||
          updateData.maxDiscount === ""
        ) {
          updateData.maxDiscount = null;
        } else {
          const max = Number(updateData.maxDiscount);

          if (!Number.isFinite(max) || max < 0) {
            return res.status(400).json({
              success: false,
              message: "Invalid maximum discount"
            });
          }

          updateData.maxDiscount = max;
        }
      }

      if (updateData.expiresAt !== undefined) {
        if (!updateData.expiresAt) {
          updateData.expiresAt = null;
        } else {
          const expiry = new Date(updateData.expiresAt);

          if (Number.isNaN(expiry.getTime())) {
            return res.status(400).json({
              success: false,
              message: "Invalid expiry date"
            });
          }

          updateData.expiresAt = expiry;
        }
      }

      if (updateData.collegeId !== undefined) {
        const college = await College.findOne({
          _id: updateData.collegeId,
          status: "active"
        });

        if (!college) {
          return res.status(400).json({
            success: false,
            message: "Selected college is not active"
          });
        }
      }

      if (updateData.courseId !== undefined) {
        if (updateData.courseId) {
          const course = await Course.findById(updateData.courseId);

          if (!course) {
            return res.status(404).json({
              success: false,
              message: "Course not found"
            });
          }

          updateData.courseId = course._id;
          updateData.courseName = course.title;
        } else {
          updateData.courseId = null;
          updateData.courseName = "All Courses";
        }
      }

      const admissionCouponIds = await CollegeAdmission.distinct(
        "couponId",
        { couponId: { $in: ids } }
      );

      const protectedIds = admissionCouponIds.map(String);

      const eligibleCoupons = await CollegeCoupon.find({
        _id: { $in: ids },
        status: { $ne: "used" },
        $or: [
          { usedByLead: null },
          { usedByLead: { $exists: false } }
        ]
      }).select("_id");

      const safeIds = eligibleCoupons
        .map(c => String(c._id))
        .filter(id => !protectedIds.includes(id));

      if (!safeIds.length) {
        return res.status(409).json({
          success: false,
          message: "No unused coupons available for editing",
          updated: 0,
          skipped: ids.length
        });
      }

      const result = await CollegeCoupon.updateMany(
        { _id: { $in: safeIds } },
        { $set: updateData },
        { runValidators: true }
      );

      return res.json({
        success: true,
        message: "Bulk coupon update completed",
        updated: result.modifiedCount,
        skipped: ids.length - result.matchedCount
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);


// ====================================
// BULK DELETE COUPONS
// ====================================
router.post(
  "/admin/coupons/bulk-delete",
  verifyAdminOrStaff,
  requireSuperAdmin,
  async (req, res) => {
    try {
      const { ids } = req.body;

      if (!Array.isArray(ids) || !ids.length) {
        return res.status(400).json({
          success: false,
          message: "Please select coupons first"
        });
      }

      if (ids.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Maximum 1000 coupons can be deleted at once"
        });
      }

      const admissionCouponIds = await CollegeAdmission.distinct(
        "couponId",
        { couponId: { $in: ids } }
      );

      const protectedIds = admissionCouponIds.map(String);

      const eligibleCoupons = await CollegeCoupon.find({
        _id: { $in: ids },
        status: { $ne: "used" },
        $or: [
          { usedByLead: null },
          { usedByLead: { $exists: false } }
        ]
      }).select("_id");

      const safeIds = eligibleCoupons
        .map(c => String(c._id))
        .filter(id => !protectedIds.includes(id));

      if (!safeIds.length) {
        return res.status(409).json({
          success: false,
          message: "No unused coupons available for deletion",
          deleted: 0,
          skipped: ids.length
        });
      }

      const result = await CollegeCoupon.deleteMany({
        _id: { $in: safeIds }
      });

      return res.json({
        success: true,
        message: "Bulk coupon deletion completed",
        deleted: result.deletedCount,
        skipped: ids.length - result.deletedCount
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);


// ====================================
// EXPORT ROUTER
// ====================================

module.exports = router;
