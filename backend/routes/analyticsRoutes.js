const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
  getAnalyticsOverview,
  getCampaignAnalytics,
  syncPostMetrics,
} = require("../controllers/analyticsController");

router.use(protect);

router.get("/overview", getAnalyticsOverview);
router.get("/campaigns/:campaignId", getCampaignAnalytics);
router.post("/posts/:id/sync", syncPostMetrics);

module.exports = router;