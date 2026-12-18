const mongoose = require("mongoose");

const recordedClassSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    // Batch association
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
      required: true,
      index: true,
    },

    // Course name
    course: {
      type: String,
      required: true,
      trim: true,
    },

    // Module / subject
    module: {
      type: String,
      default: "",
    },

    // Topic
    topic: {
      type: String,
      default: "",
    },

    // Cloudinary video URL
    videoUrl: {
      type: String,
      required: true,
    },

    cloudinaryPublicId: {
      type: String,
      required: true,
    },

    duration: {
      type: Number,
      default: 0,
    },

    thumbnail: {
      type: String,
      default: "",
    },

    order: {
      type: Number,
      default: 0,
    },

    isPublished: {
      type: Boolean,
      default: true,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
    },
  },
  {
    timestamps: true,
  }
);

recordedClassSchema.index({
  batchId: 1,
  isPublished: 1,
  order: 1,
});

module.exports = mongoose.model(
  "RecordedClass",
  recordedClassSchema
);