const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const { handleUpload } = require("../middleware/upload");
const { uploadImage, getImage } = require("../controllers/uploadController");

router.post("/", protect, handleUpload, uploadImage);
router.get("/:id", getImage);

module.exports = router;
