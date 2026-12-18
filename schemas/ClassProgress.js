const mongoose = require("mongoose");

const classProgressSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "student",
      required: true,
    },

    recordedClassId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RecordedClass",
      required: true,
    },

    watchedDuration: {
      type: Number,
      default: 0,
    },

    lastWatchedPosition: {
      type: Number,
      default: 0,
    },

    completed: {
      type: Boolean,
      default: false,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    lastWatchedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One progress record per student per class
classProgressSchema.index(
  {
    studentId: 1,
    recordedClassId: 1,
  },
  {
    unique: true,
  }
);

module.exports = mongoose.model(
  "ClassProgress",
  classProgressSchema
);