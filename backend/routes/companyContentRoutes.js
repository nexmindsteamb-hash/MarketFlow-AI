
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const {
  getCompanyContents,
  getCompanyContentById,
  approveCompanyContent,
  rejectCompanyContent,
} = require("../controllers/companyContentController");

// All routes require authentication
router.use(protect);

// View company content
router.get("/", getCompanyContents);
router.get("/:id", getCompanyContentById);

// Only admins can approve or reject content
router.patch("/:id/approve", adminOnly, approveCompanyContent);
router.patch("/:id/reject", adminOnly, rejectCompanyContent);

module.exports = router;
