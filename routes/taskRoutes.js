
const express = require("express");
const router = express.Router();

const verifyAdminOrStaff = require("../middlewares/bothverify");

const {
  requireAdmin,
  requireStaff
} = require("../middlewares/requireAdmin");

const {
  createTask,
  assignTask,
  getAllTasks,
  getSingleTask,
  editTask,
  deleteTask,
  getMyTasks,
  startTask,
  submitTask,
  approveTask,
  declineTask,
  getDateWiseTasks
} = require("../controllers/taskController");

// =================================
// ADMIN ROUTES
// =================================

// Create task
router.post(
  "/create",
  verifyAdminOrStaff,
  requireAdmin,
  createTask
);

// Assign task to single/multiple staff
router.post(
  "/assign",
  verifyAdminOrStaff,
  requireAdmin,
  assignTask
);

// Get all tasks
router.get(
  "/all",
  verifyAdminOrStaff,
  requireAdmin,
  getAllTasks
);

// Get single task
router.get(
  "/:id",
  verifyAdminOrStaff,
  requireAdmin,
  getSingleTask
);

// Edit task
router.put(
  "/edit/:id",
  verifyAdminOrStaff,
  requireAdmin,
  editTask
);

// Delete task
router.delete(
  "/delete/:id",
  verifyAdminOrStaff,
  requireAdmin,
  deleteTask
);

// Approve task
router.put(
  "/approve/:id",
  verifyAdminOrStaff,
  requireAdmin,
  approveTask
);

// Decline task
router.put(
  "/decline/:id",
  verifyAdminOrStaff,
  requireAdmin,
  declineTask
);


// =================================
// STAFF ROUTES
// =================================

// My tasks
router.get(
  "/my-tasks",
  verifyAdminOrStaff,
  requireStaff,
  getMyTasks
);

// Date-wise tasks
router.get(
  "/my-tasks/date",
  verifyAdminOrStaff,
  requireStaff,
  getDateWiseTasks
);

// Start task
router.put(
  "/start/:id",
  verifyAdminOrStaff,
  requireStaff,
  startTask
);

// Submit task
router.put(
  "/submit/:id",
  verifyAdminOrStaff,
  requireStaff,
  submitTask
);

module.exports = router;
