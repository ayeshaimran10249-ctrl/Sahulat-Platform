const express = require("express");
const router = express.Router();

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const upload = require("../config/multer");

const {
  uploadDocuments,
  getProviderStatus,
  getPendingProviders,
  reviewProvider,
} = require("../controllers/providerController");

// Provider routes
router.post(
  "/documents",
  protect,
  authorize("provider"),
  upload.array("documents", 5),
  uploadDocuments
);

router.get(
  "/status",
  protect,
  authorize("provider"),
  getProviderStatus
);

// Admin routes
router.get(
  "/pending",
  protect,
  authorize("admin"),
  getPendingProviders
);

router.patch(
  "/:id/review",
  protect,
  authorize("admin"),
  reviewProvider
);

module.exports = router;