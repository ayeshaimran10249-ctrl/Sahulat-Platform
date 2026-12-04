
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
  createBooking,
  getMyBookings,
  getAvailableBookings,
  acceptBooking,
  updateBookingStatus,
  cancelBooking,
  getAllBookings,
  trackBooking,
} = require("../controllers/bookingController");

router.post("/", protect, authorize("customer"), createBooking);
router.get("/my", protect, getMyBookings);
router.get("/available", protect, authorize("provider"), getAvailableBookings);
router.patch("/:id/accept", protect, authorize("provider"), acceptBooking);
router.patch("/:id/status", protect, authorize("provider"), updateBookingStatus);
router.patch("/:id/cancel", protect, authorize("customer"), cancelBooking);
router.get("/admin/all", protect, authorize("admin"), getAllBookings);
router.get("/track/:trackingNumber", trackBooking);

module.exports = router;
