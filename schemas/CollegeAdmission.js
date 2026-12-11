
const mongoose = require("mongoose");

const admissionSchema = new mongoose.Schema({

  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "College",
    required: true,
    index: true
  },

  couponId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CollegeCoupon",
    required: true,
    unique: true
  },

  couponCode: String,

  studentName: {
    type: String,
    required: true
  },

  fatherName: String,
  motherName: String,

  email: {
    type: String,
    required: true
  },

  mobile: {
    type: String,
    required: true
  },

  parentMobile: String,

  dob: Date,
  gender: String,
  address: String,

  qualification: String,
  passingYear: String,

 courseId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "course",
  default: null
},

  courseName: String,

  originalFees: Number,
  discountType: String,
  discountValue: Number,
  discountAmount: Number,
  finalFees: Number,

  status: {
    type: String,
    enum: [
      "New",
      "Contacted",
      "Interested",
      "Admitted",
      "Rejected"
    ],
    default: "New"
  }

}, { timestamps: true });

module.exports = mongoose.model(
  "CollegeAdmission",
  admissionSchema
);
