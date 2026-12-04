
const mongoose = require("mongoose");

const historySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: [
      "Requested",
      "Accepted",
      "On the way",
      "In Progress",
      "Completed",
      "Cancelled",
    ],
    required: true,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  note: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    serviceCategory: { type: String, required: true },
    serviceName: { type: String, required: true },
    area: { type: String, required: true },
    address: { type: String, required: true },
    description: { type: String, default: "" },
    scheduledAt: { type: Date, required: true },
    status: {
      type: String,
      enum: [
        "Requested",
        "Accepted",
        "On the way",
        "In Progress",
        "Completed",
        "Cancelled",
      ],
      default: "Requested",
    },
    history: {
      type: [historySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
