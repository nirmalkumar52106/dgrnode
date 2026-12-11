
const mongoose = require("mongoose");

const collegeSchema = new mongoose.Schema({
  collegeName: {
    type: String,
    required: true,
    trim: true
  },

  collegeCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },

  contactPerson: String,
  email: {
    type: String,
    required: true,
    lowercase: true
  },
  mobile: String,
  address: String,
  city: String,
  state: String,

  username: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true
  },

  status: {
    type: String,
    enum: ["active", "blocked"],
    default: "active"
  }

}, { timestamps: true });

module.exports = mongoose.model("College", collegeSchema);
