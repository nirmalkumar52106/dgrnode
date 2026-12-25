const express = require("express")
const bodyParser = require("body-parser")
const cors = require("cors");
const Enquiry = require("./schemas/enquiry");
const Blog = require("./schemas/blog");
const Dgr = require("./schemas/dgr");
const { Course, Instructor, Curriculum } = require("./schemas/course");
const WebEnq = require("./schemas/webEnquiry");
const Student = require("./schemas/student");
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Attendence = require("./schemas/attendence");
const Testt = require('./schemas/testsubmit');
const TestResult = require("./schemas/testsubmit");
const Test = require("./schemas/testschema");
const nodemailer = require('nodemailer');
const StudentDgrLeads = require("./schemas/dgrleads");
const Staff = require("./schemas/Staff");
const StaffAttendence = require("./schemas/staffattendence");
const AdminUsersss = require("./schemas/adminusers");
// const { verifyAdminOrStaff } = require("./middlewares/verifyuser");
const Batch = require("./schemas/studentbatch");
const verifyStaff = require("./middlewares/verifystaff");
const verifyAdminOrStaff = require("./middlewares/bothverify");
const Notes = require("./schemas/notes");
const Certificatee = require("./schemas/certificate");
const Otp = require("./schemas/otp");
const StudentOtp = require("./schemas/otp");
const upload = require("./middlewares/upload");
const uploadToCloudinary = require("./config/uploadtocloud");
const PlaceduploadToCloudinary = require("./config/Placeduploadtocloud");
const Placement = require("./schemas/placement");
const StudentuploadToCloudinary = require("./config/studentphoto");
const WaLogmodel = require("./schemas/WhatsAppLog");




//main server
const app = express()

//external configuration

app.use(bodyParser.json());
app.use(express.json({ limit: "1000mb" }));
app.use(express.urlencoded({ limit: "1000mb", extended: true }));
app.use(cors({ origin: "*", }));
require("./schemas/mongodb")



const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "jdbinfotechsolution@gmail.com",
    pass: "jbsafvdrdxacqynq",
  },
});

const multer = require("multer");
const mongoose = require("mongoose");
const Cloudinary = require("./config/cloud");

const uploadRecordedClassToCloudinary =
  require("./config/recordedClassUpload");

const studentAuth = require("./middlewares/studentAuth");

const RecordedClass = require("./schemas/RecordedClass");
const ClassProgress = require("./schemas/ClassProgress");

const uploadVideos = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 100 * 1024 * 1024,
    files: 30,
  },

  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("video/")) {
      cb(null, true);
    } else {
      cb(new Error("Only video files are allowed"));
    }
  },
});



app.post(
  "/api/recorded-classes/create",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const {
        batchId,
        title,
        description,
        module,
        topic,
        order,
        videoUrl,
        cloudinaryPublicId,
        duration,
        isPublished
      } = req.body;

      // Validate required fields
      if (
        !batchId ||
        !title ||
        !videoUrl ||
        !cloudinaryPublicId
      ) {
        return res.status(400).json({
          success: false,
          message: "Batch, title and video details are required"
        });
      }

      // Validate batch ID
      if (!mongoose.Types.ObjectId.isValid(batchId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid batch ID"
        });
      }

      // Check batch exists
      const batch = await Batch.findById(batchId);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      // Save recorded class in MongoDB
      const recordedClass = await RecordedClass.create({
        title: title.trim(),
        description: description || "",
        batchId: batch._id,
        course: batch.course,
        module: module || "",
        topic: topic || "",
        videoUrl,
        cloudinaryPublicId,
        duration: Number(duration) || 0,
        thumbnail: "",
        order: Number(order) || 0,
        isPublished: isPublished !== false
      });

      return res.status(201).json({
        success: true,
        message: "Recorded class created successfully",
        data: recordedClass
      });

    } catch (error) {
      console.error("Recorded Class Create Error:", error);

      return res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);


app.post(
  "/api/recorded-classes/upload",
  verifyAdminOrStaff,
  uploadVideos.single("video"),
  async (req, res) => {
    let uploadedVideo = null;

    try {
      const {
        batchId,
        title,
        description,
        module,
        topic,
        order
      } = req.body;

      if (!batchId || !title || !req.file) {
        return res.status(400).json({
          success: false,
          message: "Batch, title and video are required"
        });
      }

      if (!mongoose.Types.ObjectId.isValid(batchId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid batch ID"
        });
      }

      const batch = await Batch.findById(batchId);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      // Upload to Cloudinary
      uploadedVideo = await uploadRecordedClassToCloudinary(
        req.file.buffer
      );

      const recordedClass = await RecordedClass.create({
        title,
        description: description || "",
        batchId: batch._id,
        course: batch.course,
        module: module || "",
        topic: topic || "",
        videoUrl: uploadedVideo.secure_url,
        cloudinaryPublicId: uploadedVideo.public_id,
        duration: uploadedVideo.duration || 0,
        thumbnail: uploadedVideo.thumbnail_url || "",
        order: Number(order) || 0,
        isPublished: true
      });

      res.status(201).json({
        success: true,
        message: "Recorded class uploaded successfully",
        data: recordedClass
      });

    } catch (error) {

      if (uploadedVideo?.public_id) {
        await Cloudinary.uploader.destroy(
          uploadedVideo.public_id,
          { resource_type: "video" }
        ).catch(() => {});
      }

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

app.post(
  "/api/recorded-classes/bulk",
  verifyAdminOrStaff,
  uploadVideos.array("videos", 30),
  async (req, res) => {

    try {
      const { batchId, module, topic } = req.body;

      if (!batchId || !mongoose.Types.ObjectId.isValid(batchId)) {
        return res.status(400).json({
          success: false,
          message: "Valid batch ID is required"
        });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please select videos"
        });
      }

      const batch = await Batch.findById(batchId);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      const uploadedClasses = [];
      const failedClasses = [];

      // Sequential upload to avoid excessive concurrent uploads
      for (let i = 0; i < req.files.length; i++) {

        const file = req.files[i];
        let cloudVideo = null;

        try {

          cloudVideo = await uploadRecordedClassToCloudinary(
            file.buffer
          );

          const originalTitle = file.originalname
            .replace(/\.[^/.]+$/, "")
            .replace(/[_-]+/g, " ")
            .trim();

          const savedClass = await RecordedClass.create({
            title: originalTitle,
            batchId: batch._id,
            course: batch.course,
            module: module || "",
            topic: topic || "",
            videoUrl: cloudVideo.secure_url,
            cloudinaryPublicId: cloudVideo.public_id,
            duration: cloudVideo.duration || 0,
            thumbnail: cloudVideo.thumbnail_url || "",
            order: i + 1,
            isPublished: true
          });

          uploadedClasses.push(savedClass);

        } catch (error) {

          if (cloudVideo?.public_id) {
            await Cloudinary.uploader.destroy(
              cloudVideo.public_id,
              { resource_type: "video" }
            ).catch(() => {});
          }

          failedClasses.push({
            filename: file.originalname,
            error: error.message
          });

        }
      }

      res.status(200).json({
        success: failedClasses.length === 0,
        message: `${uploadedClasses.length} videos uploaded successfully`,
        total: req.files.length,
        uploaded: uploadedClasses.length,
        failed: failedClasses.length,
        uploadedClasses,
        failedClasses
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: error.message
      });

    }
  }
);


app.get(
  "/api/recorded-classes/admin",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const { batchId } = req.query;

      const filter = {};

      if (batchId) {
        if (!mongoose.Types.ObjectId.isValid(batchId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid batch ID"
          });
        }

        filter.batchId = batchId;
      }

      const classes = await RecordedClass.find(filter)
        .populate("batchId", "name course")
        .sort({ order: 1, createdAt: -1 });

      res.json({
        success: true,
        total: classes.length,
        data: classes
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);



app.post(
  "/api/recorded-classes/upload-signature",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const timestamp = Math.round(Date.now() / 1000);

      // Only sign the parameters sent to Cloudinary
      const params = {
        folder: "jdb-recorded-classes",
        timestamp: timestamp
      };

      const signature = Cloudinary.utils.api_sign_request(
        params,
        "Oaj50qXAeArtlUFA9aQCB6fcPLo"
      );

      res.status(200).json({
        success: true,
        timestamp,
        signature,
        cloudName: "dkq9lkfkr",
        apiKey: "568332969428178",
        folder: "jdb-recorded-classes"
      });

    } catch (error) {
      console.error("Cloudinary Signature Error:", error);

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);


app.get(
  "/api/recorded-classes/student",
  studentAuth,
  async (req, res) => {
    try {

      const student = req.student;

      // Find student's assigned batches
      const batches = await Batch.find({
        students: student._id
      }).select("_id name course");

      const batchIds = batches.map(batch => batch._id);

      // Find only published classes of assigned batches
      const classes = await RecordedClass.find({
        batchId: { $in: batchIds },
        isPublished: true
      })
        .populate("batchId", "name course")
        .sort({ order: 1, createdAt: 1 })
        .lean();

      // Find student's progress
      const progressRecords = await ClassProgress.find({
        studentId: student._id
      }).lean();

      const progressMap = new Map(
        progressRecords.map(item => [
          item.recordedClassId.toString(),
          item
        ])
      );

      const result = classes.map(item => {

        const progress = progressMap.get(item._id.toString());

        return {
          ...item,

          progress: progress
            ? {
                watchedDuration: progress.watchedDuration,
                lastWatchedPosition: progress.lastWatchedPosition,
                completed: progress.completed,
                completedAt: progress.completedAt
              }
            : {
                watchedDuration: 0,
                lastWatchedPosition: 0,
                completed: false,
                completedAt: null
              }
        };

      });

      res.json({
        success: true,
        student: {
          id: student._id,
          name: student.name
        },
        totalBatches: batches.length,
        totalClasses: result.length,
        data: result
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: error.message
      });

    }
  }
);

app.post(
  "/api/class-progress",
  studentAuth,
  async (req, res) => {
    try {

      const { recordedClassId, currentTime } = req.body;

      if (
        !mongoose.Types.ObjectId.isValid(recordedClassId) ||
        !Number.isFinite(currentTime) ||
        currentTime < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid progress details"
        });
      }

      const recordedClass = await RecordedClass.findOne({
        _id: recordedClassId,
        isPublished: true
      });

      if (!recordedClass) {
        return res.status(404).json({
          success: false,
          message: "Recorded class not found"
        });
      }

      // Verify student belongs to this class's batch
      const batch = await Batch.findOne({
        _id: recordedClass.batchId,
        students: req.student._id
      });

      if (!batch) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to watch this class"
        });
      }

      const position = Math.min(
        currentTime,
        recordedClass.duration || currentTime
      );

      const completed =
        recordedClass.duration > 0 &&
        position >= recordedClass.duration * 0.90;

      const update = {
        $set: {
          lastWatchedPosition: position,
          lastWatchedAt: new Date()
        },
        $max: {
          watchedDuration: position
        }
      };

      if (completed) {
        update.$set.completed = true;
        update.$set.completedAt = new Date();
      }

      const progress = await ClassProgress.findOneAndUpdate(
        {
          studentId: req.student._id,
          recordedClassId: recordedClass._id
        },
        update,
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true
        }
      );

      res.json({
        success: true,
        message: "Progress saved",
        data: progress
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

app.put(
  "/api/recorded-classes/update/:id",
  verifyAdminOrStaff,
  uploadVideos.single("video"),
  async (req, res) => {
    let newUploadedVideo = null;

    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid class ID"
        });
      }

      const recordedClass = await RecordedClass.findById(id);

      if (!recordedClass) {
        return res.status(404).json({
          success: false,
          message: "Recorded class not found"
        });
      }

      const {
        title,
        description,
        batchId,
        module,
        topic,
        order,
        isPublished
      } = req.body;

      // Update batch if provided
      if (batchId !== undefined) {

        if (!mongoose.Types.ObjectId.isValid(batchId)) {
          return res.status(400).json({
            success: false,
            message: "Invalid batch ID"
          });
        }

        const batch = await Batch.findById(batchId);

        if (!batch) {
          return res.status(404).json({
            success: false,
            message: "Batch not found"
          });
        }

        recordedClass.batchId = batch._id;
        recordedClass.course = batch.course;
      }

      if (title !== undefined) {
        if (!title.trim()) {
          return res.status(400).json({
            success: false,
            message: "Title cannot be empty"
          });
        }

        recordedClass.title = title.trim();
      }

      if (description !== undefined) {
        recordedClass.description = description;
      }

      if (module !== undefined) {
        recordedClass.module = module;
      }

      if (topic !== undefined) {
        recordedClass.topic = topic;
      }

      if (order !== undefined) {
        recordedClass.order = Number(order);
      }

      if (isPublished !== undefined) {
        recordedClass.isPublished = isPublished === "true" ||
          isPublished === true;
      }

      // Replace video if new video selected
      if (req.file) {

        newUploadedVideo =
          await uploadRecordedClassToCloudinary(req.file.buffer);

        const oldPublicId = recordedClass.cloudinaryPublicId;

        recordedClass.videoUrl = newUploadedVideo.secure_url;
        recordedClass.cloudinaryPublicId = newUploadedVideo.public_id;
        recordedClass.duration = newUploadedVideo.duration || 0;
        recordedClass.thumbnail =
          newUploadedVideo.thumbnail_url || "";

        // Reset existing student progress when video is replaced
        await ClassProgress.deleteMany({
          recordedClassId: recordedClass._id
        });

        // Delete old Cloudinary video after successful DB save
        await recordedClass.save();

        if (oldPublicId) {
          Cloudinary.uploader.destroy(oldPublicId, {
            resource_type: "video"
          }).catch(console.error);
        }

      } else {
        await recordedClass.save();
      }

      res.json({
        success: true,
        message: "Recorded class updated successfully",
        data: recordedClass
      });

    } catch (error) {

      if (newUploadedVideo?.public_id) {
        await Cloudinary.uploader.destroy(
          newUploadedVideo.public_id,
          { resource_type: "video" }
        ).catch(() => {});
      }

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

app.delete(
  "/api/recorded-classes/delete/:id",
  verifyAdminOrStaff,
  async (req, res) => {
    try {

      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid class ID"
        });
      }

      const recordedClass = await RecordedClass.findById(id);

      if (!recordedClass) {
        return res.status(404).json({
          success: false,
          message: "Recorded class not found"
        });
      }

      // Delete video from Cloudinary
      if (recordedClass.cloudinaryPublicId) {

        const cloudResult = await Cloudinary.uploader.destroy(
          recordedClass.cloudinaryPublicId,
          {
            resource_type: "video",
            invalidate: true
          }
        );

        if (
          cloudResult.result !== "ok" &&
          cloudResult.result !== "not found"
        ) {
          return res.status(500).json({
            success: false,
            message: "Cloudinary video could not be deleted",
            cloudResult
          });
        }
      }

      // Delete student progress
      await ClassProgress.deleteMany({
        recordedClassId: recordedClass._id
      });

      // Delete MongoDB record
      await RecordedClass.findByIdAndDelete(id);

      res.json({
        success: true,
        message: "Recorded class and video deleted successfully"
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: error.message
      });

    }
  }
);


app.patch(
  "/api/recorded-classes/toggle-status/:id",
  verifyAdminOrStaff,
  async (req, res) => {
    try {

      const recordedClass = await RecordedClass.findById(
        req.params.id
      );

      if (!recordedClass) {
        return res.status(404).json({
          success: false,
          message: "Recorded class not found"
        });
      }

      recordedClass.isPublished = !recordedClass.isPublished;

      await recordedClass.save();

      res.json({
        success: true,
        message: recordedClass.isPublished
          ? "Class published successfully"
          : "Class unpublished successfully",
        data: recordedClass
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: error.message
      });

    }
  }
);

app.post(
  "/send-student-admit-card",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const { studentId, pdfBase64 } = req.body;

      if (!studentId) {
        return res.status(400).json({
          success: false,
          message: "Student ID is required",
        });
      }

      if (!pdfBase64) {
        return res.status(400).json({
          success: false,
          message: "Admit card PDF is required",
        });
      }

      const student = await Student.findOne({
        studentId,
      }).lean();

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found",
        });
      }

      if (!student.email) {
        return res.status(400).json({
          success: false,
          message: "Student email address is not available",
        });
      }

      // Remove data URL prefix
      const base64Data = pdfBase64.replace(
        /^data:application\/pdf;base64,/,
        ""
      );

      const pdfBuffer = Buffer.from(base64Data, "base64");

      await transporter.sendMail({
        from: `"JDB Infotech" <${"jdbinfotechsolution@gmail.com"}>`,
        to: student.email,
        subject: `🎓 Your JDB Infotech Admit Card - ${student.studentId}`,

        html: `
          <div style="font-family:Arial,sans-serif;background:#f4f6f9;padding:30px;">
            <div style="max-width:650px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;">

              <div style="background:#123b68;color:white;padding:25px;text-align:center;">
                <h1 style="margin:0;">JDB INFOTECH</h1>
                <p style="margin:8px 0 0;">Admit Card</p>
              </div>

              <div style="padding:30px;">

                <h2 style="color:#123b68;">
                  Hello ${student.name || "Student"},
                </h2>

                <p style="font-size:15px;line-height:1.7;color:#444;">
                  Your JDB Infotech admit card has been generated successfully.
                  Please find your admit card attached with this email.
                </p>

                <div style="
                  background:#f5f8fc;
                  padding:18px;
                  border-radius:8px;
                  margin:20px 0;
                ">
                  <p>
                    <strong>Student ID:</strong>
                    ${student.studentId}
                  </p>

                  <p>
                    <strong>Course:</strong>
                    ${student.course?.name || "Not Assigned"}
                  </p>
                </div>

                <p style="font-size:14px;color:#555;">
                  Please download and keep the attached PDF safely
                  for your examination/assessment.
                </p>

                <p>
                  Regards,<br/>
                  <strong>JDB Infotech</strong>
                </p>

              </div>

              <div style="
                background:#123b68;
                color:white;
                padding:15px;
                text-align:center;
                font-size:12px;
              ">
                © ${new Date().getFullYear()} JDB Infotech
              </div>

            </div>
          </div>
        `,

        attachments: [
          {
            filename: `JDB_Admit_Card_${student.studentId}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          },
        ],
      });

      return res.status(200).json({
        success: true,
        message: `Admit card sent successfully to ${student.email}`,
      });

    } catch (error) {
      console.error("Send admit card error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to send admit card",
        error: error.message,
      });
    }
  }
);


app.post(
  "/studentregister",
  verifyAdminOrStaff,
  upload.single("photo"),
  async (req, res) => {
    try {
      let photoUrl = "";

      if (req.file) {
        const uploaded = await StudentuploadToCloudinary(
          req.file.buffer
        );

        photoUrl = uploaded.secure_url;
      }

      const {
        studentId,
        password,
        name,
        email,
        mobile,
        parentMobile,
        address,
        courseName,
        fatherName,
        motherName,
        dob,
        gender,
      } = req.body;

      const existing = await Student.findOne({ studentId });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: "Student already exists",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const newStudent = new Student({
        studentId,
        password: hashedPassword,
        name,
        email,
        mobile,
        parentMobile,
        address,

        fatherName: fatherName || "",
        motherName: motherName || "",
        dob: dob || null,
        gender: gender || "Other",

        photo: photoUrl,

        course: {
          name: courseName,
          status: "Ongoing",
        },
      });

      await newStudent.save();

      res.status(200).json({
        success: true,
        message: "Student registered successfully",
        student: {
          studentId: newStudent.studentId,
          name: newStudent.name,
          photo: newStudent.photo,
        },
      });

    } catch (error) {
      console.error("Student registration error:", error);

      res.status(500).json({
        success: false,
        message: "Registration failed",
        error: error.message,
      });
    }
  }
);

//student login
app.post("/student-login", async (req, res) => {
  const { studentId, password } = req.body;

  try {
    const student = await Student.findOne({ studentId });

    if (!student) {
      return res.status(401).json({ success: false, message: "Student ID not found" });
    }

    const isMatch = await bcrypt.compare(password, student.password);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: student._id },
      "jdbinfotech",
      { expiresIn: "7d" }
    );

    res.json({ success: true, token });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

//student profile
app.get('/student-profile', async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.json({ success: false, message: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, 'jdbinfotech');
    const student = await Student.findById(decoded.id);
    res.json({ success: true, student });
  } catch (err) {
    res.json({ success: false, message: 'Invalid token' });
  }
});

app.delete("/deletestudent/:studentId", verifyAdminOrStaff, async (req, res) => {
  try {
    const { studentId } = req.params;

    // Check if student exists
    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // 1. Delete student
    await Student.findOneAndDelete({ studentId });

    // 2. Delete attendance records
    await Attendence.deleteMany({ studentId });

    // 3. Delete test submissions
    await TestResult.deleteMany({ studentId });

    res.status(200).json({
      success: true,
      message: "Student, attendance, and test submissions deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete student",
      error: error.message,
    });
  }
});


// app.patch("/editstudent/:studentId", verifyAdminOrStaff, async (req, res) => {
//   try {
//     const { studentId } = req.params;
//     const { name, email, mobile, parentMobile, address, courseName, courseStatus, grade } = req.body;

//     const student = await Student.findOne({ studentId });
//     if (!student) {
//       return res.status(404).json({ message: "Student not found" });
//     }

//     student.name = name || student.name;
//     student.email = email || student.email;
//     student.mobile = mobile || student.mobile;
//     student.parentMobile = parentMobile || student.parentMobile;
//     student.address = address || student.address;

//     // 🔥 FIX
//     if (!student.course) {
//       student.course = {};
//     }

//     if (courseName !== undefined) {
//       student.course.name = courseName;
//     }

//     if (courseStatus !== undefined) {
//       student.course.status = courseStatus;
//     }

//     if (grade !== undefined) {
//       student.grade = grade;
//     }

//     await student.save();

//     res.status(200).json({ message: "Student updated successfully", student });

//   } catch (error) {
//     console.error("Error updating student:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// });

app.patch(
  "/editstudent/:studentId",
  verifyAdminOrStaff,
  upload.single("photo"),
  async (req, res) => {
    try {
      const { studentId } = req.params;

      const {
        name,
        email,
        mobile,
        parentMobile,
        address,
        courseName,
        courseStatus,
        grade,
        fatherName,
        motherName,
        dob,
        gender,
      } = req.body;

      const student = await Student.findOne({ studentId });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found",
        });
      }

      // Basic details
      if (name !== undefined) {
        student.name = name;
      }

      if (email !== undefined) {
        student.email = email;
      }

      if (mobile !== undefined) {
        student.mobile = mobile;
      }

      if (parentMobile !== undefined) {
        student.parentMobile = parentMobile;
      }

      if (address !== undefined) {
        student.address = address;
      }

      // Admit Card details
      if (fatherName !== undefined) {
        student.fatherName = fatherName;
      }

      if (motherName !== undefined) {
        student.motherName = motherName;
      }

      if (dob !== undefined) {
        student.dob = dob || null;
      }

      if (gender !== undefined) {
        student.gender = gender;
      }

      // Course
      if (!student.course) {
        student.course = {};
      }

      if (courseName !== undefined) {
        student.course.name = courseName;
      }

      if (courseStatus !== undefined) {
        student.course.status = courseStatus;
      }

      if (grade !== undefined) {
        student.grade = grade;
      }

      // New Photo
      if (req.file) {
        console.log("REQ.FILE:", req.file);

        const uploaded = await StudentuploadToCloudinary(req.file.buffer);

        console.log("UPLOADED:", uploaded);
        console.log("SECURE URL:", uploaded?.secure_url);

        if (!uploaded?.secure_url) {
          throw new Error("Cloudinary secure_url not received");
        }

        student.photo = uploaded.secure_url;

        console.log("PHOTO ASSIGNED:", student.photo);
      }

      console.log("===== BEFORE SAVE =====");
      console.log("Student ID:", student.studentId);
      console.log("Photo:", student.photo);

      await student.save();

      console.log("===== AFTER SAVE =====");
      console.log("Photo:", student.photo);

      const dbStudent = await Student.findOne({
        studentId: student.studentId
      }).lean();

      console.log("===== FROM DATABASE =====");
      console.log("Photo:", dbStudent.photo);
      console.log("SAVED PHOTO:", student.photo);

      await student.save();

      res.status(200).json({
        success: true,
        message: "Student updated successfully",
        student,
      });

    } catch (error) {
      console.error("Error updating student:", error);

      res.status(500).json({
        success: false,
        message: "Server error",
        error: error.message,
      });
    }
  }
);

//student update password
// app.put("/student-update-password", async (req, res) => {
//   const authHeader = req.headers.authorization;
//   const token = authHeader && authHeader.split(" ")[1];

//   if (!token) return res.status(401).json({ success: false, message: "Unauthorized" });

//   try {
//     const decoded = jwt.verify(token, "jdbinfotech");
//     console.log("Decoded JWT:", decoded);

//     const student = await Student.findById(decoded.id);
//     console.log("Student found:", student);

//     if (!student) {
//       return res.status(404).json({ success: false, message: "Student not found" });
//     }

//     const { currentPassword, newPassword } = req.body;
//     console.log("Current password from client:", currentPassword);

//     const isMatch = await bcrypt.compare(currentPassword, student.password);
//     console.log("Password match:", isMatch);

//     if (!isMatch) {
//       return res.status(400).json({ success: false, message: "Current password is incorrect" });
//     }

//     const hashedNewPassword = await bcrypt.hash(newPassword, 10);
//     student.password = hashedNewPassword;
//     await student.save();

//     res.json({ success: true, message: "Password updated successfully" });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ success: false, message: "Server error", error: err.message });
//   }
// });

//verify student
const verifyStudent = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ success: false, message: "No token" });

  try {
    const decoded = jwt.verify(token, "jdbinfotech");
    req.studentId = decoded.studentId;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};


app.post("/student-send-otp", async (req, res) => {
  try {
    const { email } = req.body;

    const student = await Student.findOne({ email });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await StudentOtp.deleteMany({ email });

    await StudentOtp.create({
      email,
      otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000) // 5 min
    });

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "jdbinfotechsolution@gmail.com",
        pass: "jbsafvdrdxacqynq",
      },
    });

    await transporter.sendMail({
      from: "JDB Infotech",
      to: email,
      subject: "Password Reset OTP",
      html: `
        <div style="font-family:Arial">
          <h2>JDB Infotech</h2>
          <p>Your OTP for password reset is:</p>
          <h1>${otp}</h1>
          <p>Valid for 5 minutes only.</p>
        </div>
      `
    });

    res.json({
      success: true,
      message: "OTP sent successfully"
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Server Error"
    });
  }
});

app.post("/student-verify-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    const otpData = await StudentOtp.findOne({ email });

    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "OTP not found"
      });
    }

    if (otpData.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired"
      });
    }

    if (otpData.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP"
      });
    }

    res.json({
      success: true,
      message: "OTP verified"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error"
    });
  }
});


app.put("/student-reset-password", async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const otpData = await StudentOtp.findOne({ email });

    if (!otpData) {
      return res.status(400).json({
        success: false,
        message: "OTP not found"
      });
    }

    if (otpData.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP"
      });
    }

    if (otpData.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired"
      });
    }

    const student = await Student.findOne({ email });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    student.password = hashedPassword;

    await student.save();

    await StudentOtp.deleteOne({ email });

    res.json({
      success: true,
      message: "Password reset successfully"
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Server Error"
    });
  }
});

app.get("/student-attendance", verifyStudent, async (req, res) => {
  try {
    const student = await Student.findOne({ studentId: req.studentId });

    if (!student) return res.status(404).json({ success: false, message: "Student not found" });

    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const monthlyAttendance = student.attendance.filter((entry) => {
      const date = new Date(entry.date);
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
    });

    res.json({ success: true, attendance: monthlyAttendance });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching attendance" });
  }
});

// Admin uploads a new test
app.post("/create-test", verifyAdminOrStaff, async (req, res) => {
  try {
    const test = new Test(req.body);
    await test.save();
    res.json({ success: true, test });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

//all test
app.get("/tests", async (req, res) => {
  const tests = await Test.find().sort({ date: -1 });
  res.json({ success: true, tests });
});

//delete
app.delete('/tests/:id', verifyAdminOrStaff, async (req, res) => {
  try {
    const deletedTest = await Test.findByIdAndDelete(req.params.id);

    if (!deletedTest) return res.status(404).json({ message: 'Test not found' });

    res.json({ message: 'Test deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting test' });
  }
});

//find by id
app.get('/tests/:id', async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }
    res.json(test);
  } catch (err) {
    console.error('Error fetching test by ID:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

//edit test
app.put('/tests/:id', verifyAdminOrStaff, async (req, res) => {
  try {
    const { title, startDateTime } = req.body;

    const updatedTest = await Test.findByIdAndUpdate(
      req.params.id,
      { title, startDateTime },
      { new: true }
    );

    if (!updatedTest) {
      return res.status(404).json({ message: 'Test not found' });
    }

    res.json(updatedTest);
  } catch (err) {
    console.error('Update Error:', err);
    res.status(500).json({ message: 'Failed to update test' });
  }
});






app.post("/submit-test", async (req, res) => {
  const { studentId, testId, answers } = req.body;
  const test = await Test.findById(testId);

  let score = 0;
  test.questions.forEach((q, index) => {
    if (q.correctAnswer === answers[index]) score++;
  });

  const submission = new TestResult({ studentId, testId, answers, score });
  await submission.save();


  const student = await Student.findOne({ studentId });


  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'jdbinfotechsolution@gmail.com',
      pass: 'jbsafvdrdxacqynq',
    },
  });

  const mailOptions = {
    from: '"JDB Infotech" <jdbinfotechsolution@gmail.com>',
    to: student.email,
    subject: 'Your Test Submission Confirmation - JDB Infotech',
    html: `
      <h2>✅ Test Submitted Successfully!</h2>
      <p>Dear <strong>${student.name}</strong>,</p>

      <p>Thank you for attempting the test titled <strong>${test.title}</strong>.</p>
      <p><strong>Your Score:</strong> ${score} / ${test.questions.length}</p>

      <hr/>
      <p>We appreciate your effort and dedication. Keep learning and growing with <strong>JDB Infotech</strong>.</p>

      <h4>📞 Contact Details:</h4>
      <p>
        <strong>JDB Infotech</strong><br/>
        305, 3rd Floor, Pink City2,<br/>
        Joshi Marg, Jhotwara, Jaipur, Rajasthan 302012<br/>
        📞 +91-7073734854<br/>
        🌐 www.jdbinfotech.co.in
      </p>

      <p style="color: gray; font-size: 13px;">This is an automated email. Please do not reply.</p>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('📧 Email sent to student successfully!');
  } catch (emailErr) {
    console.error('❌ Failed to send email:', emailErr);
  }

  res.json({ success: true, score });
});

//submission get for admin panel
app.get('/test/:testId', async (req, res) => {
  try {
    const submissions = await TestResult.find({ testId: req.params.testId })
      .sort({ score: -1 })
      .lean();

    res.json(submissions);
  } catch (err) {
    console.error("Get Submissions Error:", err);
    res.status(500).json({ message: 'Server error' });
  }
});

//test by id 
app.get("/test-history/:studentId", async (req, res) => {
  try {
    const submissions = await TestResult.find({ studentId: req.params.studentId }).populate("testId")
    res.json({ success: true, submissions });
  } catch (err) {
    console.error("Get Submissions Error:", err);
    res.status(500).json({ success: false, message: "Failed to fetch submissions" });
  }
});

//select ids
app.get('/testssss', async (req, res) => {
  try {
    const tests = await Test.find({}, '_id title'); // only return _id and title
    res.json({ tests });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tests' });
  }
});

//top students
app.get("/leaderboard/:testId", async (req, res) => {
  const top3 = await TestResult.find({ testId: req.params.testId })
    .sort({ score: -1 })
    .limit(3)
    .select("studentId score");
  res.json({ success: true, leaderboard: top3 });
});

app.get("/test/student/:studentId", async (req, res) => {
  const { studentId } = req.params;

  try {
    const submissions = await TestResult.find({ studentId }).select("testId studentId");

    if (!submissions || submissions.length === 0) {
      return res.status(200).json([]); // Always return array
    }

    res.status(200).json(submissions);
  } catch (error) {
    console.error("Error fetching submissions:", error.message);
    res.status(500).json({ message: "Server error" });
  }
});




//all student 
app.get("/allstudents", verifyAdminOrStaff, async (req, res) => {
  try {
    const students = await Student.find({});
    res.status(200).json({ success: true, students });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch students" });
  }
});

app.get('/get-student', async (req, res) => {
  const { studentId } = req.query;

  try {
    const student = await Student.findOne({ studentId });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    res.json({ success: true, student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


//student attendence
app.post('/markattendance', verifyAdminOrStaff, async (req, res) => {
  try {
    let { attendance } = req.body;

    if (!Array.isArray(attendance)) {
      attendance = [attendance];
    }

    const operations = attendance.map(entry => ({
      updateOne: {
        filter: { studentId: entry.studentId, date: entry.date },
        update: { $set: { status: entry.status } },
        upsert: true
      }
    }));

    await Attendence.bulkWrite(operations);

    res.status(200).json({
      success: true,
      message: 'Attendance processed successfully 🚀'
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


//attendence summary
app.get('/attendance-summary/:date', async (req, res) => {
  try {
    const date = req.params.date;

    const result = await Attendence.aggregate([
      { $match: { date } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ["$status", "Present"] }, 1, 0] }
          },
          absent: {
            $sum: { $cond: [{ $eq: ["$status", "Absent"] }, 1, 0] }
          }
        }
      }
    ]);

    const summary = result[0] || { total: 0, present: 0, absent: 0 };

    res.json({
      success: true,
      date,
      ...summary
    });

  } catch (err) {
    res.status(500).json({ success: false, message: 'Error fetching summary' });
  }
});

// Get Attendance for a Student
app.get('/attendance/:studentId', async (req, res) => {
  try {
    const attendance = await Attendence.find({ studentId: req.params.studentId }).sort({ date: -1 });
    res.status(200).json({ success: true, data: attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

//get attendence per day
app.get('/studentswithtodayattendance', verifyAdminOrStaff, async (req, res) => {
  try {
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Fetch all attendance records for today
    const attendanceRecords = await Attendence.find({ date: today }).lean();

    // Map studentId to attendance status
    const attendanceMap = {};
    attendanceRecords.forEach(record => {
      attendanceMap[record.studentId] = record.status; // e.g. "Present" or "Absent"
    });

    // Fetch all students
    const students = await Student.find({}).lean();


    // Combine students with attendance info
    const result = students.map(student => ({
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      mobile: student.mobile,
      parentEmail: student.parentEmail,
      address: student.address,
      attendance: attendanceMap[student.studentId] || 'Not Marked'
    }));

    res.json({ success: true, students: result });
  } catch (error) {
    console.error("Error fetching students with attendance:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});


app.get('/studentswithtodayattendancestaff', verifyStaff, async (req, res) => {
  try {
    // Get today's date in YYYY-MM-DD format
    const today = new Date().toISOString().split('T')[0];

    // Fetch all attendance records for today
    const attendanceRecords = await Attendence.find({ date: today }).lean();

    // Map studentId to attendance status
    const attendanceMap = {};
    attendanceRecords.forEach(record => {
      attendanceMap[record.studentId] = record.status; // e.g. "Present" or "Absent"
    });

    // Fetch all students
    const students = await Student.find({}).lean();


    // Combine students with attendance info
    const result = students.map(student => ({
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      mobile: student.mobile,
      parentEmail: student.parentEmail,
      address: student.address,
      attendance: attendanceMap[student.studentId] || 'Not Marked'
    }));

    res.json({ success: true, students: result });
  } catch (error) {
    console.error("Error fetching students with attendance:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});


//update attendence
app.post('/updateattendance', verifyAdminOrStaff, async (req, res) => {
  try {
    const { studentId, status } = req.body;
    if (!studentId || !status) return res.json({ success: false, message: 'Missing data' });

    const today = new Date().toISOString().slice(0, 10);

    const existing = await Attendence.findOne({ studentId, date: today });

    if (existing) {
      existing.status = status;
      await existing.save();
    } else {
      const newAttendance = new Attendence({ studentId, date: today, status });
      await newAttendance.save();
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: 'Error updating attendance' });
  }
});

app.post('/updateattendancestaff', verifyStaff, async (req, res) => {
  try {
    const { studentId, status } = req.body;
    if (!studentId || !status) return res.json({ success: false, message: 'Missing data' });

    const today = new Date().toISOString().slice(0, 10);

    const existing = await Attendence.findOne({ studentId, date: today });

    if (existing) {
      existing.status = status;
      await existing.save();
    } else {
      const newAttendance = new Attendence({ studentId, date: today, status });
      await newAttendance.save();
    }

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: 'Error updating attendance' });
  }
});


//get by date attendence
app.get('/getattendance/:studentId', verifyAdminOrStaff, async (req, res) => {
  try {
    const { studentId } = req.params;
    const attendanceRecords = await Attendence.find({ studentId }).sort({ date: 1 }); // oldest to newest
    res.json({ success: true, attendance: attendanceRecords });
  } catch (err) {
    console.error(err);
    res.json({ success: false, message: 'Error fetching attendance' });
  }
});

app.get('/attendance-percentage/:studentId', async (req, res) => {
  const { studentId } = req.params;

  const total = await Attendence.countDocuments({ studentId });
  const present = await Attendence.countDocuments({ studentId, status: "Present" });

  const percentage = total ? ((present / total) * 100).toFixed(2) : 0;

  res.json({ success: true, percentage });
});


//fees pay
app.post('/update-fees', verifyAdminOrStaff, async (req, res) => {
  const { studentId, total, paid = 0, dueDate, emi } = req.body;

  try {
    const student = await Student.findOne({ studentId });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    student.fees.total = total;
    student.fees.paid = paid;
    student.fees.dueDate = dueDate;
    student.fees.emi = emi;
    if (!student.fees.paymentHistory) student.fees.paymentHistory = [];

    await student.save();
    res.json({ success: true, message: 'Fees info updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


//pay fees
// POST /payfees
// Request body: { studentId, amount, mode }
app.post('/payfees', verifyAdminOrStaff, async (req, res) => {
  const { studentId, amount, mode } = req.body;

  if (!studentId || !amount || !mode) {
    return res.status(400).json({ success: false, message: 'Please provide studentId, amount, and mode' });
  }

  try {
    // Find student by studentId
    const student = await Student.findOne({ studentId });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Check if amount is valid and does not exceed due amount
    const dueAmount = (student.fees.total || 0) - (student.fees.paid || 0);
    if (amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than zero' });
    }
    if (amount > dueAmount) {
      return res.status(400).json({ success: false, message: `Amount exceeds due fees. Due amount is ${dueAmount}` });
    }

    // Add payment to paymentHistory
    student.fees.paymentHistory.push({
      amount,
      date: new Date(),
      mode,
    });

    // Update paid amount
    student.fees.paid = (student.fees.paid || 0) + amount;

    await student.save();

    return res.json({ success: true, message: 'Fees paid successfully' });
  } catch (err) {
    console.error('Pay fees error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});



//enquiryapis###################################################################
app.post("/addenquiry", verifyAdminOrStaff, async (req, res) => {
  let enquiry = new Enquiry()
  enquiry.namee = req.body.namee;
  enquiry.mobile = req.body.mobile;
  enquiry.email = req.body.email;
  enquiry.adress = req.body.adress;
  enquiry.dob = req.body.dob;
  enquiry.cource = req.body.cource;
  enquiry.responsee = req.body.responsee;
  enquiry.statuss = req.body.statuss;
  enquiry.comments = req.body.comments;
  enquiry.enqdate = req.body.enqdate;
  const doc = await enquiry.save()
  console.log(doc)
  console.log(req.body)
  res.json(req.body)
  try {
    if (enquiry) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "New Enquiry Added...!"
      })
    }
    else {
      res.status(404).json({
        error: err,
        message: "Something went wrong"
      });
    }
  } catch (err) {
    console.log(err)
  }

});

function makeChatId(mobile) {
  let number = String(mobile || "").replace(/\D/g, "");

  if (number.length === 10) number = "91" + number;

  if (!/^91[6-9]\d{9}$/.test(number)) {
    throw new Error("Invalid Indian mobile number");
  }

  return number + "@c.us";
}

async function sendWaapiMessage(enquiry, message, campaignId) {
  const log = await WaLogmodel.create({
    enquiryId: enquiry._id,
    name: enquiry.namee || "",
    mobile: enquiry.mobile,
    message,
    campaignId,
    status: "pending",
  });

  try {
    const url =
      `https://waapi.app/api/v1/instances/` +
      `${"106214"}/client/action/send-message`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${"9bL5kCD9c6zGDJenxaFCFI0JMiH6TUg3J7lTFQj840d3848a"}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        chatId: makeChatId(enquiry.mobile),
        message,
      }),
      signal: AbortSignal.timeout(30000),
    });

    const data = await response.json().catch(() => ({}));

    if (
      !response.ok ||
      data.status !== "success" ||
      data.data?.status !== "success"
    ) {
      throw new Error(
        data.message ||
        data.data?.message ||
        `WaAPI request failed: HTTP ${response.status}`
      );
    }

    const providerMessageId =
      data.data?.data?._data?.id?._serialized || null;

    await WaLogmodel.updateOne(
      { _id: log._id },
      {
        $set: {
          status: "sent",
          providerMessageId,
          sentAt: new Date(),
          errorMessage: "",
        },
      }
    );

    return { status: "sent", mobile: enquiry.mobile };
  } catch (error) {
    await WaLogmodel.updateOne(
      { _id: log._id },
      {
        $set: {
          status: "failed",
          errorMessage: error.message,
        },
      }
    );

    return {
      status: "failed",
      mobile: enquiry.mobile,
      error: error.message,
    };
  }
}


app.post("/api/whatsapp/send/:id", async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    const { message } = req.body;

    if (!enquiry) {
      return res.status(404).json({ message: "Enquiry not found" });
    }

    if (!message?.trim()) {
      return res.status(400).json({ message: "Message required" });
    }

    const personalizedMessage = message
      .replace(/\{\{name\}\}/g, enquiry.namee || "Student")
      .replace(/\{\{course\}\}/g, enquiry.cource || "course");

    const result = await sendWaapiMessage(
      enquiry,
      personalizedMessage,
      require("crypto").randomUUID()
    );

    res.status(200).json({ success: result.status === "sent", result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.post("/api/whatsapp/send-bulk", async (req, res) => {
  try {
    const { enquiryIds, message } = req.body;

    if (
      !Array.isArray(enquiryIds) ||
      !enquiryIds.length ||
      enquiryIds.length > 100
    ) {
      return res.status(400).json({
        message: "Please Select 1 to 100 enquiry",
      });
    }

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message required" });
    }

    const ids = [...new Set(enquiryIds.map(String))];

    if (ids.some(id => !/^[a-f\d]{24}$/i.test(id))) {
      return res.status(400).json({ message: "Invalid enquiry ID" });
    }

    const enquiries = await Enquiry.find({ _id: { $in: ids } });
    const byId = new Map(
      enquiries.map(item => [String(item._id), item])
    );
    const campaignId = require("crypto").randomUUID();
    const results = [];

    for (const id of ids) {
      const enquiry = byId.get(id);

      if (!enquiry || !enquiry.mobile) {
        results.push({
          enquiryId: id,
          status: "failed",
          error: enquiry ? "Mobile missing" : "Enquiry not found",
        });
        continue;
      }

      const result = await sendWaapiMessage(
        enquiry,
        message.trim(),
        require("crypto").randomUUID()
      );

      return res.status(result.status === "sent" ? 200 : 502).json({
        success: result.status === "sent",
        result,
      });
    }

    res.json({
      success: true,
      campaignId,
      total: ids.length,
      sent: results.filter(x => x.status === "sent").length,
      failed: results.filter(x => x.status === "failed").length,
      results,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Enquiry list
app.get("/api/whatsapp/enquiries", async (req, res) => {
  try {
    const enquiries = await Enquiry.find()
      .select("namee mobile email cource createdAt")
      .sort({ createdAt: -1 })
      .limit(500);

    res.json(enquiries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Statistics
app.get("/api/whatsapp/stats", async (req, res) => {
  try {
    const [totalEnquiries, grouped, sentEnquiryIds] = await Promise.all([
      Enquiry.countDocuments(),
      WhatsAppLog.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      WhatsAppLog.distinct("enquiryId", { status: "sent" }),
    ]);

    const stats = {
      totalEnquiries,
      totalAttempts: 0,
      sent: 0,
      failed: 0,
      pending: 0,
      enquiriesWithSuccessfulSend: sentEnquiryIds.length,
      enquiriesNeverSuccessfullySent: Math.max(
        0, totalEnquiries - sentEnquiryIds.length
      ),
    };

    grouped.forEach(item => {
      stats[item._id] = item.count;
      stats.totalAttempts += item.count;
    });

    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Message logs
app.get("/api/whatsapp/logs", async (req, res) => {
  try {
    const filter = {};

    if (["sent", "failed", "pending"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const logs = await WhatsAppLog.find(filter)
      .populate("enquiryId", "namee mobile cource")
      .sort({ createdAt: -1 })
      .limit(200);

    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


//get
app.get("/allenquiry", verifyAdminOrStaff, async (req, res) => {
  const user = await Enquiry.find();
  res.send(user);
});

//delete

app.delete("/allenquiry/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await Enquiry.findByIdAndDelete(id)
    console.log(req.body);
    if (doc) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "Enquiry Deleted...!"
      })
    };
  } catch (err) {
    res.status(404).json({
      error: err,
      message: "Something went wrong"
    });
  }
})

//get by id
app.get("/allenquiry/:id", verifyAdminOrStaff, async (req, res) => {
  const id = req.params.id;
  const result = await Enquiry.findOne({ _id: id });
  res.json({ "user": result });
});

//enquiry update
app.patch("/allenquiry/:id", verifyAdminOrStaff, async (req, res) => {
  const id = req.params.id;
  const doc = await Enquiry.findByIdAndUpdate(id, req.body)
  res.json(req.body);
});



app.post(
  "/addblog",
  verifyAdminOrStaff,
  upload.single("blogimage"),
  async (req, res) => {
    try {
      let imageUrl = "";

      if (req.file) {
        const uploaded = await uploadToCloudinary(
          req.file.buffer
        );

        imageUrl = uploaded.secure_url;
      }

      const blog = new Blog({
        blogtitle: req.body.blogtitle,
        blogdesc: req.body.blogdesc,
        blogimage: imageUrl,
        blogdate: req.body.blogdate,
        metatitle: req.body.metatitle,
        metakey: req.body.metakey,
        metadesc: req.body.metadesc,
        slugurl: req.body.slugurl,
        createdby: req.body.createdby,
      });

      const doc = await blog.save();

      // ==========================
      // EMAIL FUNCTIONALITY START
      // ==========================

      try {
        const students = await Student.find(
          {
            email: { $exists: true, $ne: "" },
          },
          "email name"
        );

        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: "jdbinfotechsolution@gmail.com",
            pass: "jbsafvdrdxacqynq",
          },
        });

        const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
        </head>
        <body style="margin:0;padding:0;background:#f4f6f9;font-family:Arial,sans-serif;">

          <div style="max-width:700px;margin:20px auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 0 10px rgba(0,0,0,0.1);">

            <div style="background:#0d6efd;padding:25px;text-align:center;">
              <h1 style="color:white;margin:0;">
                JDB INFOTECH
              </h1>
              <p style="color:white;margin-top:10px;">
                Best Institute For Web Development & Digital Marketing
              </p>
            </div>

            ${doc.blogimage
            ? `
              <img
                src="${doc.blogimage}"
                alt="${doc.blogtitle}"
                style="width:100%;display:block;"
              />
            `
            : ""
          }

           <div style="background:#f8f9fa;padding:15px;border-radius:8px;margin-top:20px;">
  <p>
    <strong>🌐 Visit Blog:</strong>
  </p>

  <a
    href="https://jdbinfotech.co.in/blog/${doc.slugurl}"
    target="_blank"
    style="
      display:inline-block;
      background:#0d6efd;
      color:#ffffff;
      text-decoration:none;
      padding:10px 20px;
      border-radius:5px;
      margin-top:10px;
    "
  >
    Read Full Blog
  </a>
</div>

            <div style="padding:25px;">

              <h2 style="color:#0d6efd;">
                ${doc.blogtitle}
              </h2>

              <div style="font-size:16px;line-height:1.8;color:#333;">
                ${doc.blogdesc}
              </div>

              <hr style="margin:25px 0;" />

              <h3 style="color:#0d6efd;">
                About JDB Infotech
              </h3>

              <p style="line-height:1.8;">
                JDB Infotech is Jaipur's leading training institute for
                Web Development, MERN Stack Development,
                React JS, Node JS, Digital Marketing,
                SEO, Google Ads and Professional IT Courses.
              </p>

              <p>
                Students get practical projects,
                internship support and placement assistance.
              </p>

              <div style="background:#f8f9fa;padding:15px;border-radius:8px;margin-top:20px;">
                <p><strong>🌐 Website:</strong>
                  <a href="https://jdbinfotech.co.in">
                    https://jdbinfotech.co.in
                  </a>
                </p>

                <p><strong>📞 Mobile:</strong>
                  <a href="tel:7073734854">
                    7073734854
                  </a>
                </p>

                <p><strong>📍 Address:</strong><br/>
                  305, 3rd Floor, Pink City 2,<br/>
                  Joshi Marg, Jhotwara,<br/>
                  Jaipur, Rajasthan
                </p>
              </div>

              <div style="text-align:center;margin-top:25px;">
                <a
                  href="https://jdbinfotech.co.in"
                  style="
                    background:#0d6efd;
                    color:white;
                    text-decoration:none;
                    padding:12px 25px;
                    border-radius:6px;
                    display:inline-block;
                  "
                >
                  Visit Website
                </a>
              </div>

            </div>

            <div style="background:#0d6efd;padding:15px;text-align:center;color:white;">
              © ${new Date().getFullYear()} JDB Infotech
            </div>

          </div>

        </body>
        </html>
        `;

        students.forEach(async (student) => {
          try {
            await transporter.sendMail({
              from: "jdbinfotechsolution@gmail.com",
              to: student.email,
              subject: `📢 New Blog Published - ${doc.blogtitle}`,
              html: emailHtml,
            });
          } catch (emailError) {
            console.log(
              "Email Error:",
              student.email,
              emailError.message
            );
          }
        });
      } catch (emailMainError) {
        console.log(
          "Email Process Error:",
          emailMainError.message
        );
      }

      // ==========================
      // EMAIL FUNCTIONALITY END
      // ==========================

      res.status(200).json({
        status: true,
        doc,
        message: "Blog Added Successfully",
      });
    } catch (err) {
      console.log(err);

      res.status(500).json({
        status: false,
        message: err.message,
      });
    }
  }
);


app.get("/allblog", async (req, res) => {
  try {
    const blogss = await Blog.find().sort({ blogdate: -1 }); // latest first
    res.status(200).json(blogss);
  } catch (err) {
    res.status(500).json({ message: "Error fetching blogs", error: err.message });
  }
});




//get by slug 
app.get("/allblog/:id", async (req, res) => {
  const slug = req.params.id;
  const result = await Blog.findOne({ slugurl: slug });
  res.json(result);
});

//get by id
app.get("/allblogs/:id", async (req, res) => {
  const id = req.params.id;
  const result = await Blog.findOne({ _id: id });
  res.json({ "result": result });
});

// delete blogs
app.delete("/allblog/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await Blog.findByIdAndDelete(id)
    if (doc) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "Blog Deleted...!"
      })
    };
  } catch (err) {
    res.status(404).json({
      error: err,
      message: "Something went wrong"
    });
  }
})

//update blogs
app.patch("/allblog/:id", verifyAdminOrStaff, async (req, res) => {
  const id = req.params.id;
  const doc = await Blog.findByIdAndUpdate(id, req.body)
  if (doc) {
    res.json(req.body);
  }
});



//dgrapi
app.post("/remove", async (req, res) => {
  const textapi = new Dgr({
    text: req.body.text,
  })


  const doc = await textapi.save()
  res.json(req.body)
  try {
    if (textapi) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "removed"
      })
    }
    else {
      res.status(404).json({
        error: err,
        message: "Something went wrong"
      });
    }
  } catch (err) {
    console.log(err)
  }
})


app.get("/getremovedata", async (req, res) => {
  const textapi = await Dgr.find()
  res.send(textapi)
})


//add courses##############################################################################
app.post("/addcourse", verifyAdminOrStaff, async (req, res) => {
  try {
    const { cardimage,
      coursecategory,
      courcedesc,
      courcecreatedby
      , courceprice,
      instructor,
      curriculum,
      courseoverview,
      whatyoulearn,
      slug,
      title,
      metatitle,
      metadescription,
      metakeyword,
      coursestatus
    } = req.body;

    // Step 1: Create Instructor
    const newInstructor = new Instructor(instructor)
    await newInstructor.save();


    const curriculumIds = [];
    for (const item of curriculum) {
      const newCurriculum = new Curriculum(item);
      await newCurriculum.save();
      curriculumIds.push(newCurriculum._id);
    }


    const newCourse = new Course({
      cardimage: cardimage,
      coursecategory: coursecategory,
      courcedesc: courcedesc,
      courcecreatedby: courcecreatedby,
      courceprice: courceprice,
      courseoverview: courseoverview,
      whatyoulearn: whatyoulearn,
      slug: slug,
      title: title,
      metatitle: metatitle,
      metadescription: metadescription,
      metakeyword: metakeyword,
      coursestatus: coursestatus,
      instructor: newInstructor._id,
      curriculum: curriculumIds,
    });

    await newCourse.save();

    res.status(201).json({ message: "Course created successfully", course: newCourse });
  } catch (error) {
    console.error("Error creating course:", error);
    res.status(500).json({ message: "Internal server error" });
  }



})

app.get("/allcourse", async (req, res) => {
  const courses = await Course.find({})
  res.send(courses)
})







app.patch(
  "/allcourse/:id",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const id = req.params.id;

      const oldCourse = await Course.findById(id);

      if (!oldCourse) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }

      const {
        cardimage,
        coursecategory,
        courcedesc,
        courcecreatedby,
        courceprice,
        instructor,
        curriculum,
        courseoverview,
        whatyoulearn,
        slug,
        title,
        metatitle,
        metadescription,
        metakeyword,
        coursestatus,
      } = req.body;

      /* ==========================
         INSTRUCTOR UPDATE
      ========================== */

      let instructorId = oldCourse.instructor;

      if (
        instructor &&
        typeof instructor === "object" &&
        Object.keys(instructor).length > 0
      ) {
        const updatedInstructor =
          await Instructor.findByIdAndUpdate(
            oldCourse.instructor,
            {
              $set: instructor,
            },
            {
              new: true,
            }
          );

        if (updatedInstructor) {
          instructorId = updatedInstructor._id;
        }
      }

      /* ==========================
         CURRICULUM UPDATE
      ========================== */

      let curriculumIds = oldCourse.curriculum;

      if (
        curriculum &&
        Array.isArray(curriculum)
      ) {
        // delete old curriculum documents
        await Curriculum.deleteMany({
          _id: {
            $in: oldCourse.curriculum,
          },
        });

        curriculumIds = [];

        for (const item of curriculum) {
          const newCurriculum =
            await Curriculum.create({
              title: item.title || "",
              description:
                item.description || "",
              videoUrl:
                item.videoUrl || "",
            });

          curriculumIds.push(
            newCurriculum._id
          );
        }
      }

      /* ==========================
         BUILD UPDATE OBJECT
      ========================== */

      const updateData = {};

      if (cardimage !== undefined)
        updateData.cardimage =
          cardimage;

      if (coursecategory !== undefined)
        updateData.coursecategory =
          coursecategory;

      if (courcedesc !== undefined)
        updateData.courcedesc =
          courcedesc;

      if (courcecreatedby !== undefined)
        updateData.courcecreatedby =
          courcecreatedby;

      if (courceprice !== undefined)
        updateData.courceprice =
          courceprice;

      if (courseoverview !== undefined)
        updateData.courseoverview =
          courseoverview;

      if (whatyoulearn !== undefined)
        updateData.whatyoulearn =
          whatyoulearn;

      if (slug !== undefined)
        updateData.slug = slug;

      if (title !== undefined)
        updateData.title = title;

      if (metatitle !== undefined)
        updateData.metatitle =
          metatitle;

      if (metadescription !== undefined)
        updateData.metadescription =
          metadescription;

      if (metakeyword !== undefined)
        updateData.metakeyword =
          metakeyword;

      if (coursestatus !== undefined)
        updateData.coursestatus =
          coursestatus;

      updateData.instructor =
        instructorId;

      updateData.curriculum =
        curriculumIds;

      /* ==========================
         UPDATE COURSE
      ========================== */

      const updatedCourse =
        await Course.findByIdAndUpdate(
          id,
          {
            $set: updateData,
          },
          {
            new: true,
          }
        )
          .populate("instructor")
          .populate("curriculum");

      return res.status(200).json({
        success: true,
        message:
          "Course updated successfully",
        updatedCourse,
      });
    } catch (error) {
      console.error(
        "Course Update Error:",
        error
      );

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
);

app.delete("/allcourse/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await Course.findByIdAndDelete(id)
    if (doc) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "Course Deleted...!"
      })
    };
  } catch (err) {
    res.status(404).json({
      error: err,
      message: "Something went wrong"
    });
  }
})

//get by id
app.get("/allcourse/:id", async (req, res) => {
  try {

    const course = await Course.findById(req.params.id)
      .populate("instructor")
      .populate("curriculum");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.json(course);
  } catch (error) {
    console.error("Error fetching course:", error);
    res.status(500).json({ message: "Server error" });
  }
});

//get by slug
app.get("/allcourses/:id", async (req, res) => {
  try {
    const slug = req.params.id;
    const course = await Course.findOne({ slug: slug })
      .populate("instructor")
      .populate("curriculum");

    if (!course) {
      return res.status(404).json({ message: "Course not found" });
    }

    res.json(course);
  } catch (error) {
    console.error("Error fetching course:", error);
    res.status(500).json({ message: "Server error" });
  }
});

//website Enquiry Api
//enquiryapis###################################################################
app.post("/webaddenq", async (req, res) => {
  let webenquiry = new WebEnq()
  webenquiry.enqname = req.body.enqname;
  webenquiry.enqmobile = req.body.enqmobile;
  webenquiry.enqemail = req.body.enqemail;
  webenquiry.enqCourse = req.body.enqCourse;
  webenquiry.enqDate = new Date();
  webenquiry.isRead = false;
  const doc = await webenquiry.save()
  res.json(req.body)
  try {
    if (webenquiry) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "New Enquiry Added...!"
      })
    }
    else {
      res.status(404).json({
        error: err,
        message: "Something went wrong"
      });
    }
  } catch (err) {
    console.log(err)
  }
});

//notify enquiry
app.put("/markenquiryread/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const result = await WebEnq.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    res.json({ status: true, data: result });
  } catch (err) {
    res.status(500).json({ status: false, error: err });
  }
});


//get
app.get("/allwebaddenq", verifyAdminOrStaff, async (req, res) => {
  const webenqq = await WebEnq.find();
  res.send(webenqq);
});

//delete

app.delete("/allwebaddenq/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await WebEnq.findByIdAndDelete(id)
    if (doc) {
      res.status(200).json({
        doc: doc,
        status: true,
        message: "Enquiry Deleted...!"
      })
    };
  } catch (err) {
    res.status(404).json({
      error: err,
      message: "Something went wrong"
    });
  }
})


//dgr mail send
// app.post("/dgr-send-form-data", async (req, res) => {
//   const { name, email, mobile, city } = req.body;

//   const student = new StudentDgrLeads({ name, email, mobile, city });
//     await student.save();


//   if (!name || !email || !mobile || !city) {
//     return res.status(400).json({ message: "All fields are required" });
//   }

//   // Simple email validation
//   const emailRegex = /\S+@\S+\.\S+/;
//   if (!emailRegex.test(email)) {
//     return res.status(400).json({ message: "Invalid email address" });
//   }

//   // Nodemailer transporter
//   const transporter = nodemailer.createTransport({
//     service: "gmail",
//     auth: {
//       user: "promotion.dgracademy@gmail.com",   // your email
//       pass: "hjpwuzwojnxqiqky",               // your Gmail app password
//     },
//   });

//   // Mail to Admin (your email)
//   const mailOptions = {
//     from: '"Dgr Academy" <promotion.dgracademy@gmail.com>',
//     to: "promotion.dgracademy@gmail.com",
//     subject: "📩 New Student Form Submission",
//     html: `
//       <h2>New Student Form Submitted</h2>
//       <p><strong>Name:</strong> ${name}</p>
//       <p><strong>Email:</strong> ${email}</p>
//       <p><strong>Mobile:</strong> ${mobile}</p>
//       <p><strong>City:</strong> ${city}</p>
//       <hr/>
//       <p>📍 This student submitted the form on your website.</p>
//     `,
//   };

//   try {
//     await transporter.sendMail(mailOptions);
//     console.log("📧 Student data sent to admin email successfully!");
//     res.json({ success: true, message: "Form submitted successfully!" });
//   } catch (err) {
//     console.error("❌ Failed to send email:", err);
//     res.status(500).json({ success: false, message: "Failed to send email" });
//   }
// });


/* ================= STAFF APIs ================= */

// ➕ Add Staff
app.post("/api/staff/add", verifyAdminOrStaff, async (req, res) => {
  try {
    const staff = await Staff.create(req.body);
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 📄 Get All Staff (Table first)
app.get("/api/staff", verifyAdminOrStaff, async (req, res) => {
  try {
    const staff = await Staff.find().sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/staff/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({ message: "Staff not found" });
    }

    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✏️ Update Staff
app.put("/api/staff/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    const staff = await Staff.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ❌ Delete Staff
app.delete("/api/staff/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    await Staff.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



/* ================= ATTENDANCE APIs ================= */

// 🟢 Mark / Update Attendance
/* ================= ATTENDANCE MARK ================= */

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

// ===================== Attendance APIs =====================

// Mark Attendance
app.post("/api/attendance/mark", verifyAdminOrStaff, async (req, res) => {
  try {
    let { staffId, date, status } = req.body;
    date = formatDate(date);        // "YYYY-MM-DD"
    const month = date.slice(0, 7); // "YYYY-MM"

    const attendance = await StaffAttendence.findOneAndUpdate(
      { staffId, date },
      { staffId, date, month, status },
      { upsert: true, new: true }
    );

    res.json(attendance);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Monthly Attendance
app.get("/api/attendance/:staffId/:month", verifyAdminOrStaff, async (req, res) => {
  try {
    const staffId = req.params.staffId;
    const month = req.params.month; // "YYYY-MM"

    const records = await StaffAttendence.find({
      staffId,
      month
    });

    const map = {};
    records.forEach(r => {
      map[r.date] = r.status; // directly use date
    });

    const [year, mon] = month.split("-");
    const daysInMonth = new Date(parseInt(year), parseInt(mon), 0).getDate();

    const result = [];
    for (let i = 1; i <= daysInMonth; i++) {
      const day = String(i).padStart(2, "0");
      const date = `${month}-${day}`;
      result.push({
        date,
        status: map[date] || "absent"
      });
    }

    res.json(result);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===================== Salary API =====================

// Attendance Based Salary
app.get("/api/salary/:staffId/:month", verifyAdminOrStaff, async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.staffId);
    if (!staff) return res.status(404).json({ error: "Staff not found" });

    const attendance = await StaffAttendence.find({
      staffId: req.params.staffId,
      month: req.params.month
    });

    let present = 0;
    let half = 0;

    attendance.forEach(a => {
      if (a.status === "present") present++;
      else if (a.status === "half") half++;
    });

    const [year, mon] = req.params.month.split("-");
    const daysInMonth = new Date(parseInt(year), parseInt(mon), 0).getDate();
    const absent = daysInMonth - (present + half);

    const perDaySalary = staff.baseSalary / 30;
    const totalSalary = (present * perDaySalary) + (half * (perDaySalary / 2));

    res.json({
      staffName: staff.name,
      month: req.params.month,
      presentDays: present,
      halfDays: half,
      absentDays: absent,
      totalDays: daysInMonth,
      totalSalary: Math.round(totalSalary)
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.post("/api/staff/login", async (req, res) => {
  try {
    const { mobile, password } = req.body;

    console.log("REQ BODY:", req.body); // 🔍 debug

    // ✅ 1. Validation
    if (!mobile || !password) {
      return res.status(400).json({
        message: "Mobile and password required"
      });
    }

    // ✅ 2. Find Staff
    const staff = await Staff.findOne({ mobile });

    if (!staff) {
      return res.status(404).json({
        message: "Staff not found"
      });
    }

    if (!staff.password) {
      return res.status(500).json({
        message: "Password not set for this staff"
      });
    }

    // ✅ 3. Password Match (Handle BOTH cases 🔥)
    let isMatch = false;

    // 👉 Case 1: Hashed password
    if (staff.password.startsWith("$2b$")) {
      isMatch = await bcrypt.compare(password, staff.password);
    }
    // 👉 Case 2: Old plain password (IMPORTANT FIX)
    else {
      isMatch = password === staff.password;
    }

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    // ✅ 4. Generate Token
    const token = jwt.sign(
      { id: staff._id, role: "staff" },
      "staffjdbinfotechsecuredatatech",
      { expiresIn: "1d" }
    );

    // ✅ 5. Response (No password)
    res.json({
      token,
      staff: {
        id: staff._id,
        name: staff.name,
        mobile: staff.mobile
      }
    });

  } catch (err) {
    console.log("LOGIN ERROR:", err); // 🔥 MUST
    res.status(500).json({
      error: err.message
    });
  }
});


app.get("/api/staff/batches", verifyStaff, async (req, res) => {
  try {
    const batches = await Batch.find({ staffId: req.staff.id }).populate("students", "studentId name");

    // Get today's date
    const today = new Date().toISOString().split("T")[0];

    // Fetch today's attendance for these students
    const studentIds = batches.flatMap((b) => b.students.map((s) => s.studentId));
    const attendanceRecords = await Attendence.find({
      studentId: { $in: studentIds },
      date: today,
    });

    // Map studentId => status
    const attendanceMap = {};
    attendanceRecords.forEach((a) => {
      attendanceMap[a.studentId] = a.status;
    });

    // Attach todayStatus to each student
    const batchesWithAttendance = batches.map((b) => ({
      ...b.toObject(),
      students: b.students.map((s) => ({
        ...s.toObject(),
        todayStatus: attendanceMap[s.studentId] || "Not Marked",
      })),
    }));

    res.json({ success: true, batches: batchesWithAttendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});



//admin login api
// app.post("/adminnnnregister", async (req, res) => {
//   try {
//     const { username, email, password, mobile } = req.body;

//     const hashPassword = await bcrypt.hash(password, 10);

//     const user = new AdminUsersss({
//       username,
//       email,
//       password: hashPassword,
//       mobile,
//       role: "admin" // first admin
//     });

//     await user.save();
//     res.json({ msg: "Admin Created" });

//   } catch (err) {
//     res.status(500).json(err);
//   }
// });

//admin login
app.post("/adminlogin", async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body;

    // ✅ user find by email OR mobile
    const user = await AdminUsersss.findOne({
      $or: [{ email: emailOrMobile }, { mobile: emailOrMobile }]
    });

    if (!user) {
      return res.status(400).json({ msg: "User not found" });
    }

    // ✅ password check
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Wrong password" });
    }

    // ✅ JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        permissions: user.permissions
      },
      "asdfghjiuwetyhbnergbh853njgsdfysf2wsedrfthghybn", // 🔥 use env
      { expiresIn: "7d" }
    );

    res.json({
      msg: "Login successful",
      token,
      user
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ msg: "Server error" });
  }
});


app.get("/admin-profile", verifyAdminOrStaff, async (req, res) => {
  try {
    // req.user.id comes from verifyAdminOrStaff middleware
    const user = await AdminUsersss.findById(req.user.id).select("-password -__v");

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

///create subadmin
app.post("/admin-create-subadmin", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }

    const { username, email, password, mobile, permissions } = req.body;

    const hashPassword = await bcrypt.hash(password, 10);

    const user = new AdminUsersss({
      username,
      email,
      password: hashPassword,
      mobile,
      role: "subadmin",
      permissions
    });

    await user.save();
    res.json({ msg: "Sub Admin Created" });

  } catch (err) {
    res.status(500).json(err);
  }
});


app.get("/admin-subadmins", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }

    const users = await AdminUsersss.find({ role: "subadmin" });
    res.json(users);

  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
});


app.put("/admin-update-subadmin/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }

    const { permissions, mobile, username } = req.body;

    const safePermissions = {
      manageStudents: permissions?.manageStudents || false,
      manageFees: permissions?.manageFees || false,
      manageCourses: permissions?.manageCourses || false,
      enquiry: permissions?.enquiry || false,
      staff: permissions?.staff || false,
      test: permissions?.test || false,
    };

    const updated = await AdminUsersss.findByIdAndUpdate(
      req.params.id,
      { username, mobile, permissions: safePermissions },
      { new: true }
    );

    res.json({ msg: "Updated", updated });

  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
});


app.patch("/admin-toggle-block/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }

    const user = await AdminUsersss.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({ msg: user.isBlocked ? "User Blocked" : "User Unblocked" });

  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
});


app.delete("/admin-delete-subadmin/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Access Denied" });
    }

    await AdminUsersss.findByIdAndDelete(req.params.id);

    res.json({ msg: "Subadmin Deleted Permanently" });

  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
});


//student bacth
const isValidTimeSlot = (start, end) => {
  const startHour = parseInt(start.split(":")[0]);
  const endHour = parseInt(end.split(":")[0]);

  return (
    startHour >= 9 &&
    endHour <= 18 &&
    endHour - startHour === 1
  );
};


app.post("/api/batch/create", verifyAdminOrStaff, async (req, res) => {
  try {
    const { name, start, end, staffId, course, currentSubject, currentTopic } = req.body;

    // ✅ Time validation
    if (!isValidTimeSlot(start, end)) {
      return res.status(400).json({ msg: "Invalid time slot" });
    }

    // ✅ Required validation
    if (!course) {
      return res.status(400).json({ msg: "Course is required" });
    }

    const batch = new Batch({
      name,
      timing: { start, end },
      staffId,

      // ✅ NEW fields
      course,
      currentSubject: currentSubject || "",
      currentTopic: currentTopic || "",

      // ✅ Optional: agar create time pe hi history dalni ho
      topicHistory: currentSubject && currentTopic ? [{
        subject: currentSubject,
        topic: currentTopic
      }] : []
    });

    await batch.save();
    res.json(batch);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/batch/add-student", verifyAdminOrStaff, async (req, res) => {
  const { batchId, studentId } = req.body;

  try {
    const batch = await Batch.findById(batchId);

    if (!batch.students.includes(studentId)) {
      batch.students.push(studentId);
      await batch.save();
    }

    res.json({ msg: "Student added" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.post("/api/batch/move-student", verifyAdminOrStaff, async (req, res) => {
  const { fromBatchId, toBatchId, studentId } = req.body;

  try {
    await Batch.findByIdAndUpdate(fromBatchId, {
      $pull: { students: studentId }
    });

    await Batch.findByIdAndUpdate(toBatchId, {
      $addToSet: { students: studentId }
    });

    res.json({ msg: "Student moved" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/batch/:id", verifyAdminOrStaff, async (req, res) => {
  try {
    await Batch.findByIdAndDelete(req.params.id);

    res.json({ msg: "Batch deleted only" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/batch/all", verifyAdminOrStaff, async (req, res) => {
  try {
    const batches = await Batch.find()
      .populate("students")
      .populate("staffId");

    res.json(batches);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/batch/remove-student", verifyAdminOrStaff, async (req, res) => {
  const { batchId, studentId } = req.body;

  await Batch.findByIdAndUpdate(batchId, {
    $pull: { students: studentId }
  });

  res.json({ msg: "Student removed from batch" });
});

app.put("/api/batch/update/:id", async (req, res) => {
  try {
    const {
      name,
      start,
      end,
      staffId,
      course,
      currentSubject,
      currentTopic
    } = req.body;

    const batch = await Batch.findById(req.params.id);

    if (!batch) {
      return res.status(404).json({ msg: "Batch not found" });
    }

    // ✅ Basic fields update
    if (name) batch.name = name;
    if (start && end) batch.timing = { start, end };
    if (staffId) batch.staffId = staffId;
    if (course) batch.course = course;

    // ✅ Subject & Topic update
    if (currentSubject) batch.currentSubject = currentSubject;
    if (currentTopic) batch.currentTopic = currentTopic;

    // ✅ History save (only if both provided)
    if (currentSubject && currentTopic) {
      batch.topicHistory.push({
        subject: currentSubject,
        topic: currentTopic
      });
    }

    await batch.save();

    res.json({ msg: "Batch updated", batch });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// notes api

const createSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .replace(/\s+/g, "-");
};



/* =====================================================
   ADD NOTE
===================================================== */

app.post("/api/notes/add", async (req, res) => {
  try {
    const {
      title,
      category,
      shortDescription,
      content,
      metaTitle,
      metaDescription,
      metaKeywords,
      featuredImage,
    } = req.body;

    const slug = createSlug(title);

    const existingSlug = await Notes.findOne({ slug });

    if (existingSlug) {
      return res.status(400).json({
        success: false,
        message: "Slug Already Exists",
      });
    }

    const newNote = new Notes({
      title,
      slug,
      category,
      shortDescription,
      content,
      metaTitle,
      metaDescription,
      metaKeywords,
      featuredImage,
    });

    await newNote.save();

    res.status(201).json({
      success: true,
      message: "Note Added Successfully",
      data: newNote,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   GET ALL NOTES
===================================================== */

app.get("/api/notes", async (req, res) => {
  try {
    const notes = await Notes.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      total: notes.length,
      data: notes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   GET NOTE BY ID
===================================================== */

app.get("/api/notes/id/:id", async (req, res) => {
  try {
    const note = await Notes.findById(req.params.id);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note Not Found",
      });
    }

    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   GET NOTE BY SLUG
===================================================== */

app.get("/api/notes/slug/:slug", async (req, res) => {
  try {
    const note = await Notes.findOne({
      slug: req.params.slug,
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note Not Found",
      });
    }

    res.status(200).json({
      success: true,
      data: note,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   UPDATE NOTE
===================================================== */

app.patch("/api/notes/update/:id", async (req, res) => {
  try {
    const {
      title,
      category,
      shortDescription,
      content,
      metaTitle,
      metaDescription,
      metaKeywords,
      featuredImage,
    } = req.body;

    const slug = createSlug(title);

    const updatedNote = await Notes.findByIdAndUpdate(
      req.params.id,
      {
        title,
        slug,
        category,
        shortDescription,
        content,
        metaTitle,
        metaDescription,
        metaKeywords,
        featuredImage,
      },
      {
        new: true,
      }
    );

    res.status(200).json({
      success: true,
      message: "Note Updated Successfully",
      data: updatedNote,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   DELETE NOTE
===================================================== */

app.delete("/api/notes/delete/:id", async (req, res) => {
  try {
    await Notes.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: "Note Deleted Successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   SEARCH NOTES
===================================================== */

app.get("/api/search/:keyword", async (req, res) => {
  try {
    const keyword = req.params.keyword;

    const notes = await Notes.find({
      $or: [
        {
          title: {
            $regex: keyword,
            $options: "i",
          },
        },

        {
          category: {
            $regex: keyword,
            $options: "i",
          },
        },

        {
          metaKeywords: {
            $regex: keyword,
            $options: "i",
          },
        },
      ],
    });

    res.status(200).json({
      success: true,
      total: notes.length,
      data: notes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});



/* =====================================================
   RELATED NOTES
===================================================== */

app.get("/api/related/:category", async (req, res) => {
  try {
    const notes = await Notes.find({
      category: req.params.category,
    }).limit(10);

    res.status(200).json({
      success: true,
      data: notes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


app.post("/certificate/add", verifyAdminOrStaff, async (req, res) => {

  try {

    const {
      studentName,
      fatherName,
      rollNo,
      certificateId,
      courseName,
      startDate,
      endDate,
      verifiedDate,
      status,
    } = req.body;

    // CHECK DUPLICATE ID

    const existingCertificate = await Certificatee.findOne({
      certificateId,
    });

    if (existingCertificate) {
      return res.status(400).json({
        success: false,
        message: "Certificate ID Already Exists",
      });
    }

    const certificate = new Certificatee({
      studentName,
      fatherName,
      rollNo,
      certificateId,
      courseName,
      startDate,
      endDate,
      verifiedDate,
      status,
    });

    await certificate.save();

    res.status(201).json({
      success: true,
      message: "Certificate Added Successfully",
      certificate,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});



/*
========================================
GET ALL CERTIFICATES
========================================
*/

app.get("/certificate/all", verifyAdminOrStaff, async (req, res) => {

  try {

    const certificates = await Certificatee.find()
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      total: certificates.length,
      certificates,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});



/*
========================================
GET SINGLE CERTIFICATE
========================================
*/

app.get("/certificate/:id", async (req, res) => {

  try {

    const certificate = await Certificatee.findById(req.params.id);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate Not Found",
      });
    }

    res.json({
      success: true,
      certificate,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});



/*
========================================
UPDATE CERTIFICATE
========================================
*/

app.patch("/certificate/update/:id", verifyAdminOrStaff, async (req, res) => {

  try {

    const certificate = await Certificatee.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
      }
    );

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate Not Found",
      });
    }

    res.json({
      success: true,
      message: "Certificate Updated Successfully",
      certificate,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});



/*
========================================
DELETE CERTIFICATE
========================================
*/

app.delete("/certificate/delete/:id", verifyAdminOrStaff, async (req, res) => {

  try {

    const certificate = await Certificatee.findByIdAndDelete(
      req.params.id
    );

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate Not Found",
      });
    }

    res.json({
      success: true,
      message: "Certificate Deleted Successfully",
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});



/*
========================================
VERIFY CERTIFICATE
========================================
*/

app.get("/certificate/verify/:certificateId", async (req, res) => {

  try {

    const certificate = await Certificatee.findOne({
      certificateId: req.params.certificateId,
    });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Invalid Certificate",
      });
    }

    res.json({
      success: true,
      message: "Valid Certificate",
      certificate,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

});


// placed students

app.post(
  "/addplacement",
  verifyAdminOrStaff,
  upload.single("image"),
  async (req, res) => {
    let uploadedImage = null;

    try {
      const {
        name,
        package,
        designation,
        company,
        description,
        location,
        batch,
        skills,
        achievement,
        isActive,
        displayOrder,
      } = req.body;

      if (
        !name ||
        !package ||
        !designation ||
        !company ||
        !description ||
        !location ||
        !batch ||
        !achievement
      ) {
        return res.status(400).json({
          success: false,
          message: "Please fill all required fields",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Student image is required",
        });
      }

      uploadedImage = await PlaceduploadToCloudinary(
        req.file.buffer,
        "placements"
      );

      let formattedSkills = [];

      if (skills) {
        formattedSkills = skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean);
      }

      const placement = new Placement({
        name,
        image: uploadedImage.secure_url,
        imagePublicId: uploadedImage.public_id,
        package,
        designation,
        company,
        description,
        location,
        batch,
        skills: formattedSkills,
        achievement,
        isActive:
          isActive !== undefined
            ? String(isActive) === "true"
            : true,
        displayOrder: Number(displayOrder) || 0,
      });

      const savedPlacement =
        await placement.save();

      return res.status(201).json({
        success: true,
        message: "Placement added successfully",
        placement: savedPlacement,
      });
    } catch (error) {
      if (uploadedImage?.public_id) {
        await Cloudinary.uploader.destroy(
          uploadedImage.public_id
        );
      }

      return res.status(500).json({
        success: false,
        message: "Unable to add placement",
        error: error.message,
      });
    }
  }
);

app.get(
  "/allplacements",
  async (req, res) => {
    try {
      const placements = await Placement.find().sort({
        displayOrder: 1,
        createdAt: -1,
      });

      return res.status(200).json({
        success: true,
        placements,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to fetch placements",
        error: error.message,
      });
    }
  }
);



app.get(
  "/publicplacements",
  async (req, res) => {
    try {
      const placements = await Placement.find({
        isActive: true,
      }).sort({
        displayOrder: 1,
        createdAt: -1,
      });

      return res.status(200).json({
        success: true,
        placements,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to fetch placements",
        error: error.message,
      });
    }
  }
);

app.get(
  "/placement/:id",
  async (req, res) => {
    try {
      const placement = await Placement.findById(
        req.params.id
      );

      if (!placement) {
        return res.status(404).json({
          success: false,
          message: "Placement not found",
        });
      }

      return res.status(200).json({
        success: true,
        placement,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to fetch placement",
        error: error.message,
      });
    }
  }
);


app.patch(
  "/updateplacement/:id",
  verifyAdminOrStaff,
  upload.single("image"),
  async (req, res) => {
    let newUploadedImage = null;

    try {
      const placement = await Placement.findById(
        req.params.id
      );

      if (!placement) {
        return res.status(404).json({
          success: false,
          message: "Placement not found",
        });
      }

      const {
        name,
        package,
        designation,
        company,
        description,
        location,
        batch,
        skills,
        achievement,
        isActive,
        displayOrder,
      } = req.body;

      const updateData = {};

      if (name !== undefined) {
        updateData.name = name;
      }

      if (package !== undefined) {
        updateData.package = package;
      }

      if (designation !== undefined) {
        updateData.designation = designation;
      }

      if (company !== undefined) {
        updateData.company = company;
      }

      if (description !== undefined) {
        updateData.description = description;
      }

      if (location !== undefined) {
        updateData.location = location;
      }

      if (batch !== undefined) {
        updateData.batch = batch;
      }

      if (achievement !== undefined) {
        updateData.achievement = achievement;
      }

      if (skills !== undefined) {
        updateData.skills = skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean);
      }

      if (isActive !== undefined) {
        updateData.isActive =
          String(isActive) === "true";
      }

      if (displayOrder !== undefined) {
        updateData.displayOrder =
          Number(displayOrder) || 0;
      }

      if (req.file) {
        newUploadedImage =
          await uploadToCloudinary(
            req.file.buffer,
            "placements"
          );

        updateData.image =
          newUploadedImage.secure_url;

        updateData.imagePublicId =
          newUploadedImage.public_id;
      }

      const updatedPlacement =
        await Placement.findByIdAndUpdate(
          req.params.id,
          updateData,
          {
            new: true,
            runValidators: true,
          }
        );

      if (
        req.file &&
        placement.imagePublicId
      ) {
        await Cloudinary.uploader.destroy(
          placement.imagePublicId
        );
      }

      return res.status(200).json({
        success: true,
        message: "Placement updated successfully",
        placement: updatedPlacement,
      });
    } catch (error) {
      if (newUploadedImage?.public_id) {
        await Cloudinary.uploader.destroy(
          newUploadedImage.public_id
        );
      }

      return res.status(500).json({
        success: false,
        message: "Unable to update placement",
        error: error.message,
      });
    }
  }
);

app.delete(
  "/deleteplacement/:id",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const placement = await Placement.findById(
        req.params.id
      );

      if (!placement) {
        return res.status(404).json({
          success: false,
          message: "Placement not found",
        });
      }

      if (placement.imagePublicId) {
        await Cloudinary.uploader.destroy(
          placement.imagePublicId
        );
      }

      await Placement.findByIdAndDelete(
        req.params.id
      );

      return res.status(200).json({
        success: true,
        message: "Placement deleted successfully",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Unable to delete placement",
        error: error.message,
      });
    }
  }
);


app.patch(
  "/placementstatus/:id",
  verifyAdminOrStaff,
  async (req, res) => {
    try {
      const placement = await Placement.findById(
        req.params.id
      );

      if (!placement) {
        return res.status(404).json({
          success: false,
          message: "Placement not found",
        });
      }

      placement.isActive =
        !placement.isActive;

      await placement.save();

      return res.status(200).json({
        success: true,
        message: placement.isActive
          ? "Placement activated successfully"
          : "Placement deactivated successfully",
        placement,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message:
          "Unable to update placement status",
        error: error.message,
      });
    }
  }
);


app.use("/api/college",  require("./routes/collegePortal"));

app.use("/api/tasks", require("./routes/taskRoutes"));




app.listen(5000, () => {
  console.log("App started...")
})