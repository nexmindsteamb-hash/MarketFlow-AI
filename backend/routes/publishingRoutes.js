const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
  approvePost,
  publishPostNow,
  schedulePost,
  reschedulePost,
  cancelPost,
  getPostHistory,
} = require("../controllers/publishingController");

router.use(protect);

router.patch("/:id/approve", approvePost);
router.post("/:id/publish", publishPostNow);
router.patch("/:id/schedule", schedulePost);
router.patch("/:id/reschedule", reschedulePost);
router.patch("/:id/cancel", cancelPost);
router.get("/:id/history", getPostHistory);

module.exports = router;
