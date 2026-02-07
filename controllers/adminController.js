const User = require("../models/User");
const Notification  = require("../models/Notification");

/* 🔹 Get all users */
exports.getAllUsers = async (req, res) => {
  try {
     const adminId = req.user.userId; // ya req.user.userId

     console.log("LOGGED IN ADMIN:", req.user.id);

    const users = await User.find({
      _id: { $ne: adminId }   
    })
      .select("firstName middleName lastName fullName email gender city caste state profileImage userId");
    
      

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      msg: "Failed to fetch users",
    });
  }
};


exports.logout = async (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
  });

  return res.status(200).json({
    success: true,
    message: "Admin logged out successfully",
  });
};

exports.deleteUser = async (req, res) => {
  try {
    const userIdToDelete = req.params.id;

    // 👇 Prevent admin from deleting self
    if (userIdToDelete === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account",
      });
    }

    const user = await User.findById(userIdToDelete);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    await user.deleteOne(); // or User.findByIdAndDelete(userIdToDelete);

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
      userId: userIdToDelete,
    });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete user",
    });
  }
};


/*exports.getAdminInterestNotifications = async (req, res) => {
  try {
    console.log("token available!");

    // Fetch all notifications with type 'interest' and populate sender & recipient
    const notifications = await Notification.find({ type: "response",          // ✅ correct type
      "extra.status": "accepted"  })
      .populate({ path: "senderId", select: "fullName email" }) // senderId ko populate karo
      .populate({ path: "recipientId", select: "fullName email" }) // recipientId ko populate karo
      .sort({ createdAt: -1 });

    if (!notifications || notifications.length === 0) {
      return res.status(200).json({ interests: [] });
    }

    // Map to frontend-friendly format
    const formattedNotifications = notifications.map((n) => ({
      _id: n._id,
      sender: n.senderId,      // frontend expects 'sender'
      receiver: n.recipientId, // frontend expects 'receiver'
      status: n.extra?.status || "pending",
      createdAt: n.createdAt,
    }));

    return res.status(200).json({ interests: formattedNotifications });
  } catch (error) {
    console.error("ADMIN INTEREST ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch notifications" });
  }
};*/

exports.getAdminInterestNotifications = async (req, res) => {
  try {
    const notifications = await Notification.aggregate([
      {
        $match: {
          type: "response",
          "extra.status": "accepted",
        }
      },
      {
        $group: {
          _id: {
            pair: {
              $cond: [
                { $lt: ["$senderId", "$recipientId"] },
                ["$senderId", "$recipientId"],
                ["$recipientId", "$senderId"]
              ]
            }
          },
          doc: { $first: "$$ROOT" }
        }
      },
      { $replaceRoot: { newRoot: "$doc" } },
      { $sort: { createdAt: -1 } }
    ]);

    // 🔥 populate
    await Notification.populate(notifications, [
      { path: "senderId", select: "fullName email" },
      { path: "recipientId", select: "fullName email" },
    ]);

    // ✅ EMPTY WALA HATA DO
    const formattedNotifications = notifications
      .filter(n => n.senderId && n.recipientId) // 👈 यही fix है
      .map(n => ({
        _id: n._id,
        sender: n.senderId,
        receiver: n.recipientId,
        status: n.extra?.status || "accepted",
        createdAt: n.createdAt,
      }));

    return res.status(200).json({ interests: formattedNotifications });

  } catch (error) {
    console.error("ADMIN INTEREST ERROR:", error);
    return res.status(500).json({ message: "Failed to fetch notifications" });
  }
};
