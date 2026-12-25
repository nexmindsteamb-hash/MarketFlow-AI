const mongoose = require("mongoose");
const { GridFSBucket } = mongoose.mongo;

const BUCKET_NAME = "uploads";

function getBucket() {
  if (!mongoose.connection || !mongoose.connection.db) {
    throw new Error("Database connection is not ready.");
  }
  return new GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });
}

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image file provided." });
    }

    const bucket = getBucket();
    const filename = `${Date.now()}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const uploadStream = bucket.openUploadStream(filename, {
      contentType: req.file.mimetype,
      metadata: { originalName: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size },
    });

    await new Promise((resolve, reject) => {
      uploadStream.on("error", reject);
      uploadStream.on("finish", resolve);
      uploadStream.end(req.file.buffer);
    });

    const fileId = uploadStream.id.toString();
    const url = `${req.protocol}://${req.get("host")}/api/upload/${fileId}`;

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully.",
      data: { id: fileId, url, filename, mimetype: req.file.mimetype, size: req.file.size },
    });
  } catch (error) {
    console.error("Image upload error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to upload image.", error: error.message });
  }
};

exports.getImage = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid image ID." });
    }

    const bucket = getBucket();
    const files = await bucket.find({ _id: new mongoose.Types.ObjectId(id) }).toArray();
    if (!files || files.length === 0) {
      return res.status(404).json({ success: false, message: "Image not found." });
    }

    const file = files[0];
    const mimeType = (file.metadata && file.metadata.mimetype) || file.contentType || "application/octet-stream";
    res.set("Content-Type", mimeType);
    res.set("Content-Disposition", `inline; filename="${file.filename}"`);

    const downloadStream = bucket.openDownloadStream(new mongoose.Types.ObjectId(id));
    downloadStream.on("error", () => {
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "Failed to retrieve image." });
      }
    });
    downloadStream.pipe(res);
  } catch (error) {
    console.error("Image retrieval error:", error.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Failed to retrieve image.", error: error.message });
    }
  }
};
