
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      default: "General"
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium"
    },

    assignDate: {
      type: Date,
      required: true
    },

    deadline: {
      type: Date,
      required: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    attachments: [{
      type: String
    }],

    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

taskSchema.index({ assignDate: 1, deadline: 1 });

module.exports = mongoose.model("Task", taskSchema);
