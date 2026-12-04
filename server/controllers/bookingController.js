
const Booking = require("../models/Booking");
const Counter = require("../models/Counter");
const Provider = require("../models/Provider");

const statuses = [
  "Requested",
  "Accepted",
  "On the way",
  "In Progress",
  "Completed",
  "Cancelled",
];

// Customer creates booking
exports.createBooking = async (req, res) => {
  try {
    const {
      serviceCategory,
      serviceName,
      area,
      address,
      description,
      scheduledAt,
    } = req.body;

  if (
  !serviceCategory ||
  !serviceName ||
  !area ||
  !address ||
  !scheduledAt ||
  isNaN(Date.parse(scheduledAt)) ||
  new Date(scheduledAt) <= new Date()
) {
  return res.status(400).json({
    message: "Please provide valid booking details and a future date",
  });
}

    const year = new Date().getFullYear();
    const counter = await Counter.findOneAndUpdate(
      { name: `booking-${year}` },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );

    const trackingNumber =
      `SH-${year}-${String(counter.seq).padStart(4, "0")}`;

    const booking = await Booking.create({
      trackingNumber,
      customer: req.user._id,
      serviceCategory,
      serviceName,
      area,
      address,
      description,
      scheduledAt,
      status: "Requested",
      history: [{
        status: "Requested",
        changedBy: req.user._id,
        note: "Booking created",
      }],
    });

    res.status(201).json({
      message: "Booking created successfully",
      booking,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Customer sees own bookings; provider sees assigned jobs
exports.getMyBookings = async (req, res) => {
  try {
    const filter =
      req.user.role === "customer"
        ? { customer: req.user._id }
        : { provider: req.user._id };

    const bookings = await Booking.find(filter)
      .populate("customer", "name email")
      .populate("provider", "name email")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Verified provider sees available jobs
exports.getAvailableBookings = async (req, res) => {
  try {
    const provider = await Provider.findOne({
      user: req.user._id,
      status: "verified",
    });

    if (!provider) {
      return res.status(403).json({
        message: "Your provider account is not verified",
      });
    }

    const bookings = await Booking.find({
      status: "Requested",
      provider: null,
    }).sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Verified provider accepts an available job
exports.acceptBooking = async (req, res) => {
  try {
    const provider = await Provider.findOne({
      user: req.user._id,
      status: "verified",
    });

    if (!provider) {
      return res.status(403).json({
        message: "Provider verification required",
      });
    }

    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "Requested",
        provider: null,
      },
      {
        $set: { provider: req.user._id, status: "Accepted" },
        $push: {
          history: {
            status: "Accepted",
            changedBy: req.user._id,
            note: "Provider accepted the booking",
          },
        },
      },
      { new: true, runValidators: true }
    );

    if (!booking) {
      return res.status(409).json({
        message: "Booking is unavailable or already accepted",
      });
    }

    res.json({ message: "Booking accepted", booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Provider updates assigned booking status
exports.updateBookingStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    const transitions = {
      Accepted: "On the way",
      "On the way": "In Progress",
      "In Progress": "Completed",
    };

    if (!Object.values(transitions).includes(status)) {
      return res.status(400).json({
        message: "Invalid next status",
      });
    }

    const currentBooking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user._id,
    });

    if (!currentBooking) {
      return res.status(404).json({
        message: "Assigned booking not found",
      });
    }

    if (transitions[currentBooking.status] !== status) {
      return res.status(400).json({
        message: "Invalid status transition",
      });
    }

    const booking = await Booking.findOneAndUpdate(
      {
        _id: currentBooking._id,
        provider: req.user._id,
        status: currentBooking.status,
      },
      {
        $set: { status },
        $push: {
          history: {
            status,
            changedBy: req.user._id,
            note: note || "",
          },
        },
      },
      { new: true, runValidators: true }
    );

    if (!booking) {
      return res.status(409).json({
        message: "Booking changed. Please refresh.",
      });
    }

    res.json({ message: "Booking status updated", booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Customer cancels own requested booking
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        customer: req.user._id,
        status: "Requested",
      },
      {
        $set: { status: "Cancelled" },
        $push: {
          history: {
            status: "Cancelled",
            changedBy: req.user._id,
            note: "Cancelled by customer",
          },
        },
      },
      { new: true, runValidators: true }
    );

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found or cannot be cancelled",
      });
    }

    res.json({ message: "Booking cancelled", booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Admin views all bookings
exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "name email")
      .populate("provider", "name email")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Public tracking with limited information
exports.trackBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      trackingNumber: req.params.trackingNumber,
    }).select(
      "trackingNumber serviceName serviceCategory status history.createdAt history.status"
    );

    if (!booking) {
      return res.status(404).json({
        message: "Tracking number not found",
      });
    }

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
