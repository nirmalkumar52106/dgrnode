
const mongoose = require("mongoose");

const taskAssignmentSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true
    },

    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true
    },

    status: {
      type: String,
      enum: [
        "Assigned",
        "In Progress",
        "Submitted",
        "Approved",
        "Rework"
      ],
      default: "Assigned"
    },

    isActive: {
      type: Boolean,
      default: true
    },

    startedAt: Date,

    submittedAt: Date,

    approvedAt: Date,

    submissionRemarks: {
      type: String,
      default: ""
    },

    submissionAttachments: [{
      type: String
    }],

    adminRemarks: {
      type: String,
      default: ""
    },

    history: [
      {
        action: {
          type: String,
          enum: [
            "Assigned",
            "Started",
            "Submitted",
            "Approved",
            "Declined",
            "Resubmitted",
            "Unassigned"
          ]
        },

        remarks: {
          type: String,
          default: ""
        },

        attachments: [String],

        performedBy: {
          type: mongoose.Schema.Types.ObjectId,
          required: true
        },

        performedAt: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  { timestamps: true }
);

taskAssignmentSchema.index(
  { task: 1, staff: 1 },
  { unique: true }
);

taskAssignmentSchema.index({
  staff: 1,
  status: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "TaskAssignment",
  taskAssignmentSchema
);
