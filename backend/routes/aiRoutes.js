const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const loadApprovedCompanyContent = require("../middleware/loadApprovedCompanyContent");
const aiController = require("../../ai/src/controllers/aiController");

router.use(protect);

router.post("/generate", loadApprovedCompanyContent, aiController.generate);
router.post("/regenerate", loadApprovedCompanyContent, aiController.regenerate);

module.exports = router;