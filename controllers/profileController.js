const Notification = require('../models/Notification');
const User = require('../models/User');
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage });
const cloudinary = require('../utils/cloudinary');
const sharp = require('sharp');

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password"); 
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user); 
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.profile = async (req, res) => {
    
      try {
        const currentUserId = req.user.userId;
    
    const users = await User.find({ _id: { $ne: currentUserId } });

    // Notifications involving current user (sender ya recipient)
    const notifications = await Notification.find({
      $or: [
        { senderId: currentUserId },
        { recipientId: currentUserId }
      ]
    });

    // Users ke saath interest status map karna
    const usersWithStatus = users.map(user => {
      const sentInterest = notifications.find(n =>
        n.senderId.toString() === currentUserId &&
        n.recipientId.toString() === user._id.toString() &&
        n.type === "interest"
      );

      const receivedInterest = notifications.find(n =>
        n.senderId.toString() === user._id.toString() &&
        n.recipientId.toString() === currentUserId &&
        n.type === "interest"
      );

      const responseNotification = notifications.find(n =>
        ((n.senderId.toString() === user._id.toString() && n.recipientId.toString() === currentUserId) ||
        (n.senderId.toString() === currentUserId && n.recipientId.toString() === user._id.toString())) &&
        n.type === "response"
      );

      let interestStatus = "none";

          interestStatus = "none";
        
          if (responseNotification?.extra?.status === "accepted") {
                interestStatus = "accepted";
        } else if (responseNotification?.extra?.status === "rejected") {
                  interestStatus = "rejected";
          } else if (sentInterest && !responseNotification) {
                  interestStatus = "pending";
         } else {
                      interestStatus = "none";
          }


      return {
        ...user.toObject(),
        interestResponse: { status: interestStatus }
      };
    });

    res.json(usersWithStatus);

  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
};

exports.profileId = async (req, res) => {
   //console.log(`backend id: ${req.params.id}`);
  try {
    const user = await User.findById(req.params.id).select('-password'); 
    if (!user) return res.status(404).json({ message: 'User not found' });
       res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.uploadPhoto = async (req, res) => {
  console.log("uploaded");

  try {
    // Resize image to a maximum width of 1200px (you can adjust this)
    const compressedImage = await sharp(req.file.buffer)
      .resize({ width: 1200 }) // optional resizing
      .toBuffer();

    const stream = cloudinary.uploader.upload_stream(
      { folder: 'profile_pictures' },
      async (error, result) => {
        if (error) {
          console.error("Cloudinary error:", error);
          return res.status(500).json({ message: 'Cloudinary upload failed', error });
        }

        await User.findByIdAndUpdate(req.user.userId, {
          profileImage: result.secure_url,
        });
        return res.status(200).json({
          message: 'Profile image uploaded successfully',
          imageUrl: result.secure_url,
        });
      }
    );

    stream.end(compressedImage);
  } catch (error) {
    console.error("Server error:", error);
    return res.status(500).json({ message: 'Upload failed', error });
  }
};



exports.updateJob = async (req, res) => {
  try {
    const { occupation, company, income, jobLocation, experience } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: { jobDetails: req.body } },
      { new: true }
    );

    res.status(200).json({ message: 'Job details updated', user: updatedUser });
  } catch (err) {
    console.error("Error updating job details:", err);
    res.status(500).json({ error: 'Server error while updating job details' });
  }
};

exports.updateFamily = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      fatherName,
      fatherOccupation,
      motherName,
      motherOccupation,
      noOfBrothers,
      noOfSisters,
      familyStatus,
      familyType,
      familyValues,
    } = req.body;

    if (!fatherName || !motherName) {
      return res.status(400).json({ error: "Father's and Mother's name are required." });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        familyBackground: {
          fatherName,
          fatherOccupation,
          motherName,
          motherOccupation,
          noOfBrothers: noOfBrothers || 0,
          noOfSisters: noOfSisters || 0,
          familyStatus,
          familyType,
          familyValues,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ message: "Family background updated successfully", familyBackground: updatedUser.familyBackground });
  } catch (error) {
    console.error("Error updating family background:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.updateReligion = async (req, res) => {
  try {
    const userId = req.user.userId;
    const updates = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
     { $set: { religionCulture: updates } }, // ✅ Correct field name
   { new: true }
 );


    res.json({ message: "Religion and cultural info updated", user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: "Server error while updating religion info" });
  }
};

exports.updatePartnerPreference = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
     { $set: { partnerPreference: req.body } }, // ✅ Correct field name
   { new: true }
 );
    res.json({ message: "Partner preference updated successfully",user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
};


exports.updateEducation = async (req, res) =>{

  try {
    const userId = req.user.userId;
    console.log("educatio id:",userId)
    console.log("education req.body:",req.body);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
     { $set: { education: req.body } }, // ✅ Correct field name
   { new: true }
 );

    res.json({ message: "Education details updated", user: updatedUser });
  } catch (err) {
    console.error("Error updating education details:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/auth/update/other-info
exports.updateOtherInfo = async (req, res) => {
  try {
    const userId = req.user.userId;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
     { $set: { otherInformation: req.body } }, // ✅ Correct field name
   { new: true }
 );

    res.json({ message: "Other information updated", user: updatedUser });
  } catch (err) {
    console.error("Error updating other information:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};
