const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const {
  getAccounts,
  connectAccount,
  checkAccountStatus,
  disconnectAccount,
} = require("../controllers/socialAccountController");

router.use(protect);

router.get("/", getAccounts);
router.post("/connect", connectAccount);
router.get("/:id/status", checkAccountStatus);
router.patch("/:id/disconnect", disconnectAccount);

module.exports = router;
