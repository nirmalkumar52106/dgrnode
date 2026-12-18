const Cloudinary = require("./cloud");
const streamifier = require("streamifier");

const uploadRecordedClassToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = Cloudinary.uploader.upload_stream(
      {
        folder: "JDB_Infotech/Recorded_Classes",
        resource_type: "video",
        chunk_size: 6000000,
        eager: [
          {
            format: "jpg",
            transformation: [
              { width: 640, height: 360, crop: "fill" }
            ]
          }
        ],
        eager_async: true,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    streamifier.createReadStream(buffer).pipe(stream);
  });
};

module.exports = uploadRecordedClassToCloudinary;