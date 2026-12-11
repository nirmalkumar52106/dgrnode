
const mongoose = require("mongoose");

const collegeCouponSchema = new mongoose.Schema({

  couponCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },

  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "College",
    required: true,
    index: true
  },

  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    default: null
  },

  courseName: {
    type: String,
    default: "All Courses"
  },

  discountType: {
    type: String,
    enum: ["percentage", "fixed"],
    required: true
  },

  discountValue: {
    type: Number,
    required: true,
    min: 1
  },

  maxDiscount: {
    type: Number,
    default: null
  },

  status: {
    type: String,
    enum: ["active", "used", "expired", "disabled"],
    default: "active",
    index: true
  },

  expiresAt: {
    type: Date,
    default: null
  },

  usedAt: Date,

  usedByLead: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CollegeAdmission",
    default: null
  }

}, { timestamps: true });

module.exports = mongoose.model(
  "CollegeCoupon",
  collegeCouponSchema
);
