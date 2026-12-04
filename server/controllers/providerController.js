
const Provider = require("../models/Provider");
const User = require("../models/User");

exports.uploadDocuments = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: "Please upload at least one document",
      });
    }

    const documents = req.files.map((file) => ({
      filename: file.originalname,
      path: file.filename,
    }));

    const provider = await Provider.findOneAndUpdate(
      { user: req.user._id },
      {
        $push: { documents: { $each: documents } },
        $set: { status: "pending", rejectionReason: "" },
      },
      { new: true, upsert: true, runValidators: true }
    );

    await User.findByIdAndUpdate(req.user._id, {
      isVerified: false,
    });

    res.status(200).json({
      message: "Documents uploaded successfully. Awaiting admin approval.",
      provider,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProviderStatus = async (req, res) => {
  try {
    const provider = await Provider.findOne({
      user: req.user._id,
    });

    if (!provider) {
      return res.status(404).json({
        message: "Provider profile not found",
      });
    }

    res.json({
      status: provider.status,
      rejectionReason: provider.rejectionReason,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPendingProviders = async (req, res) => {
  try {
    const providers = await Provider.find({
      status: "pending",
    }).populate("user", "name email");

    res.json(providers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.reviewProvider = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!["verified", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid provider status",
      });
    }

    const provider = await Provider.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({
        message: "Provider not found",
      });
    }

    if (status === "verified" && provider.documents.length === 0) {
      return res.status(400).json({
        message: "Cannot verify provider without documents",
      });
    }

    if (status === "rejected" && !rejectionReason) {
      return res.status(400).json({
        message: "Rejection reason is required",
      });
    }

    provider.status = status;
    provider.rejectionReason =
      status === "rejected" ? rejectionReason : "";

    await provider.save();

    await User.findByIdAndUpdate(provider.user, {
      isVerified: status === "verified",
    });

    res.json({
      message: `Provider ${status} successfully`,
      provider,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
