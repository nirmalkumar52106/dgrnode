
const Task = require("../schemas/Task");
const TaskAssignment = require("../schemas/TaskAssignment");
const Staff = require("../schemas/Staff");

// Get Admin ID from existing JWT
const getAdminId = (req) => {
  return req.user?._id || req.user?.id || req.user?.userId;
};

// Get Staff ID from existing JWT
const getStaffId = (req) => {
  return req.staff?._id || req.staff?.id || req.staff?.staffId;
};

// Date validation
const validDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) ? date : null;
};

// =====================================
// 1. ADMIN - CREATE TASK
// =====================================

exports.createTask = async (req, res) => {
  try {
    const adminId = getAdminId(req);

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Admin ID missing in token"
      });
    }

    const {
      title,
      description,
      category,
      priority,
      assignDate,
      deadline,
      attachments
    } = req.body;

    if (!title || !description || !assignDate || !deadline) {
      return res.status(400).json({
        success: false,
        message: "Title, description, assign date and deadline required"
      });
    }

    const startDate = validDate(assignDate);
    const endDate = validDate(deadline);

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid task dates"
      });
    }

    if (endDate < startDate) {
      return res.status(400).json({
        success: false,
        message: "Deadline cannot be before assign date"
      });
    }

    const task = await Task.create({
      title,
      description,
      category: category || "General",
      priority: priority || "Medium",
      assignDate: startDate,
      deadline: endDate,
      createdBy: adminId,
      attachments: attachments || []
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 2. ADMIN - ASSIGN TASK TO STAFF
// =====================================

exports.assignTask = async (req, res) => {
  try {
    const adminId = getAdminId(req);

    const { taskId, staffIds } = req.body;

    if (!taskId || !Array.isArray(staffIds) || staffIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Task ID and staff IDs required"
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      isDeleted: false
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    const uniqueIds = [...new Set(staffIds.map(String))];

    const validStaff = await Staff.find({
      _id: { $in: uniqueIds },
      isActive: true
    }).select("_id");

    if (validStaff.length !== uniqueIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more staff IDs are invalid or inactive"
      });
    }

    const results = [];

    for (const staff of validStaff) {
      let assignment = await TaskAssignment.findOne({
        task: taskId,
        staff: staff._id
      });

      if (assignment) {
        if (assignment.isActive) {
          results.push({
            staffId: staff._id,
            message: "Already assigned"
          });
          continue;
        }

        // Reactivate old assignment without deleting history
        assignment.isActive = true;
        assignment.status = "Assigned";
        assignment.startedAt = null;
        assignment.submittedAt = null;
        assignment.approvedAt = null;

        assignment.history.push({
          action: "Assigned",
          remarks: "Task reassigned",
          performedBy: adminId
        });

        await assignment.save();

      } else {
        assignment = await TaskAssignment.create({
          task: taskId,
          staff: staff._id,
          status: "Assigned",
          isActive: true,
          history: [{
            action: "Assigned",
            remarks: "New task assigned",
            performedBy: adminId
          }]
        });
      }

      results.push(assignment);
    }

    res.status(200).json({
      success: true,
      message: "Task assignment process completed",
      assignments: results
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 3. ADMIN - GET ALL TASKS
// =====================================

exports.getAllTasks = async (req, res) => {
  try {
    const {
      status,
      priority,
      date,
      staffId,
      includeDeleted,
      page = 1,
      limit = 20
    } = req.query;

    const filter = {};

    if (includeDeleted !== "true") {
      filter.isDeleted = false;
    }

    if (priority) filter.priority = priority;

    if (date) {
      const start = validDate(date);

      if (!start) {
        return res.status(400).json({
          success: false,
          message: "Invalid date"
        });
      }

      start.setUTCHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);

      filter.assignDate = {
        $gte: start,
        $lt: end
      };
    }

    const skip = (Number(page) - 1) * Number(limit);

    let tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const taskIds = tasks.map(task => task._id);

    const assignmentFilter = {
      task: { $in: taskIds },
      isActive: true
    };

    if (status) assignmentFilter.status = status;
    if (staffId) assignmentFilter.staff = staffId;

    const assignments = await TaskAssignment.find(assignmentFilter)
      .populate("staff", "name mobile email")
      .sort({ createdAt: -1 });

    const taskData = tasks.map(task => ({
      ...task,
      assignments: assignments.filter(
        assignment =>
          assignment.task.toString() === task._id.toString()
      )
    }));

    const total = await Task.countDocuments(filter);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      tasks: taskData
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 4. ADMIN - GET SINGLE TASK
// =====================================

exports.getSingleTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    const assignments = await TaskAssignment.find({
      task: task._id
    }).populate("staff", "name mobile email");

    res.status(200).json({
      success: true,
      task,
      assignments
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 5. ADMIN - EDIT TASK
// =====================================

exports.editTask = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      priority,
      assignDate,
      deadline,
      attachments,
      staffIds
    } = req.body;

    const task = await Task.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    const newStart = assignDate
      ? validDate(assignDate)
      : task.assignDate;

    const newDeadline = deadline
      ? validDate(deadline)
      : task.deadline;

    if (!newStart || !newDeadline || newDeadline < newStart) {
      return res.status(400).json({
        success: false,
        message: "Invalid assign date or deadline"
      });
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (category !== undefined) task.category = category;
    if (priority !== undefined) task.priority = priority;
    if (assignDate !== undefined) task.assignDate = newStart;
    if (deadline !== undefined) task.deadline = newDeadline;
    if (attachments !== undefined) task.attachments = attachments;

    await task.save();

    // Optional staff assignment changes
    if (staffIds !== undefined) {
      if (!Array.isArray(staffIds)) {
        return res.status(400).json({
          success: false,
          message: "staffIds must be an array"
        });
      }

      const adminId = getAdminId(req);
      const requestedIds = [...new Set(staffIds.map(String))];

      const validStaff = await Staff.find({
        _id: { $in: requestedIds },
        isActive: true
      }).select("_id");

      if (validStaff.length !== requestedIds.length) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive staff selected"
        });
      }

      const existing = await TaskAssignment.find({
        task: task._id,
        isActive: true
      });

      const existingIds = existing.map(
        item => item.staff.toString()
      );

      const toAdd = requestedIds.filter(
        id => !existingIds.includes(id)
      );

      const toRemove = existing.filter(
        item => !requestedIds.includes(item.staff.toString())
      );

      // Do not remove staff who already submitted or got approved
      const protectedAssignments = toRemove.filter(
        item => ["Submitted", "Approved"].includes(item.status)
      );

      if (protectedAssignments.length) {
        return res.status(409).json({
          success: false,
          message: "Submitted or approved staff assignments cannot be removed",
          protectedAssignments: protectedAssignments.map(item => item._id)
        });
      }

      for (const item of toRemove) {
        item.isActive = false;
        item.history.push({
          action: "Unassigned",
          remarks: "Removed by admin",
          performedBy: adminId
        });
        await item.save();
      }

      for (const staffId of toAdd) {
        const old = await TaskAssignment.findOne({
          task: task._id,
          staff: staffId
        });

        if (old) {
          old.isActive = true;
          old.status = "Assigned";
          old.history.push({
            action: "Assigned",
            remarks: "Added through task edit",
            performedBy: adminId
          });
          await old.save();
        } else {
          await TaskAssignment.create({
            task: task._id,
            staff: staffId,
            history: [{
              action: "Assigned",
              remarks: "Added through task edit",
              performedBy: adminId
            }]
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 6. ADMIN - DELETE TASK
// =====================================

exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      isDeleted: false
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    task.isDeleted = true;
    await task.save();

    res.status(200).json({
      success: true,
      message: "Task deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 7. STAFF - GET MY TASKS
// =====================================

exports.getMyTasks = async (req, res) => {
  try {
    const staffId = getStaffId(req);

    if (!staffId) {
      return res.status(401).json({
        success: false,
        message: "Staff ID missing in token"
      });
    }

    const { status, type } = req.query;

    const filter = {
      staff: staffId,
      isActive: true
    };

    if (status) filter.status = status;

    const assignments = await TaskAssignment.find(filter)
      .populate({
        path: "task",
        match: { isDeleted: false }
      })
      .sort({ createdAt: -1 });

    let result = assignments.filter(item => item.task);

    if (type === "today") {
      const now = new Date();
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);

      const end = new Date(now);
      end.setHours(23, 59, 59, 999);

      result = result.filter(item =>
        item.task.assignDate >= start &&
        item.task.assignDate <= end
      );
    }

    if (type === "upcoming") {
      const now = new Date();
      result = result.filter(item =>
        item.task.assignDate > now
      );
    }

    if (type === "previous") {
      const now = new Date();
      result = result.filter(item =>
        item.task.deadline < now
      );
    }

    res.status(200).json({
      success: true,
      total: result.length,
      tasks: result
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 8. STAFF - START TASK
// =====================================

exports.startTask = async (req, res) => {
  try {
    const staffId = getStaffId(req);

    const assignment = await TaskAssignment.findOne({
      _id: req.params.id,
      staff: staffId,
      isActive: true
    }).populate("task");

    if (!assignment || !assignment.task || assignment.task.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Assigned task not found"
      });
    }

    if (!["Assigned", "Rework"].includes(assignment.status)) {
      return res.status(400).json({
        success: false,
        message: "Task cannot be started in current status"
      });
    }

    assignment.status = "In Progress";

    if (!assignment.startedAt) {
      assignment.startedAt = new Date();
    }

    assignment.history.push({
      action: "Started",
      remarks: "Staff started the task",
      performedBy: staffId
    });

    await assignment.save();

    res.status(200).json({
      success: true,
      message: "Task started successfully",
      assignment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 9. STAFF - SUBMIT TASK
// =====================================

exports.submitTask = async (req, res) => {
  try {
    const staffId = getStaffId(req);

    const { remarks, attachments } = req.body;

    const assignment = await TaskAssignment.findOne({
      _id: req.params.id,
      staff: staffId,
      isActive: true
    }).populate("task");

    if (!assignment || !assignment.task || assignment.task.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Assigned task not found"
      });
    }

    if (!["In Progress", "Rework"].includes(assignment.status)) {
      return res.status(400).json({
        success: false,
        message: "Start the task before submitting"
      });
    }

    const action = assignment.status === "Rework"
      ? "Resubmitted"
      : "Submitted";

    assignment.status = "Submitted";
    assignment.submittedAt = new Date();
    assignment.submissionRemarks = remarks || "";
    assignment.submissionAttachments = attachments || [];
    assignment.adminRemarks = "";

    assignment.history.push({
      action,
      remarks: remarks || "",
      attachments: attachments || [],
      performedBy: staffId
    });

    await assignment.save();

    res.status(200).json({
      success: true,
      message: "Task submitted for admin approval",
      assignment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 10. ADMIN - APPROVE TASK
// =====================================

exports.approveTask = async (req, res) => {
  try {
    const adminId = getAdminId(req);

    const assignment = await TaskAssignment.findOne({
      _id: req.params.id,
      isActive: true
    }).populate("task");

    if (!assignment || !assignment.task || assignment.task.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Task assignment not found"
      });
    }

    if (assignment.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Only submitted tasks can be approved"
      });
    }

    assignment.status = "Approved";
    assignment.approvedAt = new Date();
    assignment.adminRemarks = req.body.remarks || "Task approved";

    assignment.history.push({
      action: "Approved",
      remarks: assignment.adminRemarks,
      performedBy: adminId
    });

    await assignment.save();

    res.status(200).json({
      success: true,
      message: "Task approved successfully",
      assignment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 11. ADMIN - DECLINE TASK
// =====================================

exports.declineTask = async (req, res) => {
  try {
    const adminId = getAdminId(req);

    const { remarks } = req.body;

    if (!remarks || !remarks.trim()) {
      return res.status(400).json({
        success: false,
        message: "Decline reason is required"
      });
    }

    const assignment = await TaskAssignment.findOne({
      _id: req.params.id,
      isActive: true
    }).populate("task");

    if (!assignment || !assignment.task || assignment.task.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Task assignment not found"
      });
    }

    if (assignment.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Only submitted tasks can be declined"
      });
    }

    assignment.status = "Rework";
    assignment.adminRemarks = remarks;
    assignment.approvedAt = null;

    assignment.history.push({
      action: "Declined",
      remarks,
      performedBy: adminId
    });

    await assignment.save();

    res.status(200).json({
      success: true,
      message: "Task declined. Staff can resubmit it.",
      assignment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// =====================================
// 12. STAFF - DATE WISE TASKS
// =====================================

exports.getDateWiseTasks = async (req, res) => {
  try {
    const staffId = getStaffId(req);
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Date is required. Use YYYY-MM-DD"
      });
    }

    const start = validDate(date);

    if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format"
      });
    }

    start.setUTCHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);

    const tasks = await TaskAssignment.find({
      staff: staffId,
      isActive: true
    }).populate({
      path: "task",
      match: {
        isDeleted: false,
        assignDate: {
          $gte: start,
          $lt: end
        }
      }
    });

    const result = tasks.filter(item => item.task);

    res.status(200).json({
      success: true,
      date,
      total: result.length,
      tasks: result
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
