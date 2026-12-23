const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");
const c = require("../controllers/generatedContentController");

router.use(protect);

router.post("/", c.saveDraft);
router.get("/", c.listContent);
router.patch("/:id", c.editContent);
router.patch("/:id/approve", adminOnly, c.approveContent);
router.patch("/:id/reject", adminOnly, c.rejectContent);
router.post("/:id/create-post", c.createPostFromContent);

module.exports = router;
