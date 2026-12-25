const express = require("express");
const router = express.Router();

const verifyAdminOrStaff = require("../middlewares/bothverify");

const {
  createTask,
  assignTask,
  getAllTasks,
  getSingleTask,
  editTask,
  deleteTask,
  approveTask,
  declineTask,
  getMyTasks,
  getDateWiseTasks,
  startTask,
  submitTask
} = require("../controllers/taskController");

// ADMIN ROUTES
router.post("/create", verifyAdminOrStaff, createTask);
router.post("/assign", verifyAdminOrStaff, assignTask);
router.get("/all", verifyAdminOrStaff, getAllTasks);
router.put("/edit/:id", verifyAdminOrStaff, editTask);
router.delete("/delete/:id", verifyAdminOrStaff, deleteTask);
router.put("/approve/:id", verifyAdminOrStaff, approveTask);
router.put("/decline/:id", verifyAdminOrStaff, declineTask);

// STAFF ROUTES
router.get("/my-tasks", verifyAdminOrStaff, getMyTasks);
router.get("/my-tasks/date", verifyAdminOrStaff, getDateWiseTasks);
router.put("/start/:id", verifyAdminOrStaff, startTask);
router.put("/submit/:id", verifyAdminOrStaff, submitTask);

// LAST ROUTE
router.get("/:id", verifyAdminOrStaff, getSingleTask);

module.exports = router;