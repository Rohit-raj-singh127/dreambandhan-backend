const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

const User = require("../models/User");
const TempUser = require("../models/TempUser");
const verifyToken  = require("../middleware/authMiddleware");

const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage });
const cloudinary = require('../utils/cloudinary');
const calculateAge = require("../utils/calculateAge");

const generateUserId = require('../utils/generateUserId');


const Notification = require('../models/Notification');
const {markNotificationsAsRead , respondToInterest} = require('../controllers/notificationController');



const cors = require("cors");

// Allow requests from your frontend origin
router.use(cors({
  origin: "http://localhost:3000", // Your React app's URL
  credentials: true, // Important if you're using cookies
}));



const OTP_EXPIRY = 5 * 60 * 1000; // 5 minutes

// Email setup
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Send OTP Route
router.post("/send-otp", async (req, res) => {
  const { email } = req.body;

  if (!email || !email.match(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)) {
    return res.status(400).json({ message: "Invalid email format." });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({ message: "Email already registered." });
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  console.log("OTP:",otp);
  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  const expiresAt = Date.now() + OTP_EXPIRY;

  await TempUser.findOneAndUpdate(
    { email },
    { email, otp: otpHash, otpExpires: expiresAt },
    { upsert: true }
  );

  // Send OTP email
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Your OTP Code",
      text: `Your OTP code is: ${otp}. It expires in 5 minutes.`,
    });
    res.json({ message: "OTP sent successfully." });
  } catch (err) {
    console.error("Email error:", err);
    res.status(500).json({ message: "Failed to send OTP." });
  }
});

// Register Route
router.post("/register", async (req, res) => {
  const {
    firstName,
    middleName,
    lastName,
    fullName,
    email,
    phone,
    password,
    gender,
    dob,
    city,
    state,
    caste,
    subCaste,
    lookingFor,
    otp,
  } = req.body;

  const temp = await TempUser.findOne({ email });
  if (!temp) return res.status(400).json({ message: "No OTP requested for this email." });

  if (Date.now() > temp.otpExpires) {
    await TempUser.deleteOne({ email });
    return res.status(400).json({ message: "OTP expired. Please request a new one." });
  }

  const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
  if (otpHash !== temp.otp) {
    return res.status(400).json({ message: "Invalid OTP." });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

 let isUnique=false;
 let userId;
  do {
   userId = generateUserId(gender);
  const existing = await User.findOne({ userId });
  if (!existing) isUnique = true;
 } while (!isUnique);


  const newUser = new User({
    firstName,
    middleName,
    lastName,
    fullName,
    email,
    phone,
    password: hashedPassword,
    gender,
    dob,
    city,
    state,
    caste,
    subCaste,
    lookingFor,
    userId
  });

  try {
    await newUser.save();
    await TempUser.deleteOne({ email });

    const token = jwt.sign({ userId: newUser._id,UserId:newUser.userId}, process.env.JWT_SECRET, { expiresIn: "7d" });
    
    res.cookie('token', token, {
      httpOnly: true,
      secure: true,            // set to true in production (with HTTPS)
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
   res.status(201).json({ message: 'User registered successfully' });

  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Error registering user" });
  }
});



// POST /api/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  
  if (!email || !password) {
    return res.status(400).json({ message: "Please enter all fields." });
  }

  try {
    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid password." });
    }

    // Create JWT token
    const token = jwt.sign(
      { userId: user._id, UserId: user.userId },
       process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Send success response
    res.cookie("token", token, {
      httpOnly: true,             // JS access nahi kar sakta
      secure: true,               // HTTPS only
      sameSite: "Strict",         // CSRF protection
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
res.json({ message: "Login successful", user: { userId: user._id, email: user.email } });


  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});




// Logout Route
router.get('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: false, // Set to true in production with HTTPS
    sameSite: 'Strict'
  });
  return res.status(200).json({ message: 'Logged out successfully' });
});



router.get("/verify-token", verifyToken, (req, res) => {
  res.status(200).json({ message: "Token is valid" });
});




router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password"); // token se user id milti hai
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user); 
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

const sharp = require('sharp');

router.post('/upload-profile-picture',verifyToken, upload.single('profile'), async (req, res) => {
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
});




router.post('/interests', verifyToken, async (req, res) => {
  try {
    console.log("Loading Notification model");
    console.log('req.body:', req.body);
    const { recipientId } = req.body;
    console.log("Loading Notification model 1",recipientId);
     
     console.log("req.user:",req.user);
     console.log("Loaded Notification:", Notification);

    const notification = new Notification({
      senderId: req.user.userId,
      recipientId,
      type: 'interest',
      message: 'User sent you an interest',
      extra: {
        status: 'pending'},
    });
   console.log("Loading Notification model 2");

    await notification.save();

    res.status(201).json({ message: 'Interest sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/notifications', verifyToken , async (req, res) => {
  try {
    const notifications = await Notification.find({
      recipientId: req.user.userId,
    }).populate('senderId', 'userId profileImage')
    .sort({ createdAt: -1 }); // optional: latest first
// debug
      
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});



router.post('/notifications/:id/respond', verifyToken, respondToInterest);
router.post('/notifications/mark-as-read', verifyToken,markNotificationsAsRead );

router.get("/profile", verifyToken, async (req, res) => {

  try {
    const currentUserId = req.user.userId;

    // Sab users except current user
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
});

router.get('/profile/:id',verifyToken,async (req, res) => {
   //console.log(`backend id: ${req.params.id}`);
  try {
    const user = await User.findById(req.params.id).select('-password'); 
        console.log("user0:",user);// exclude password
    if (!user) return res.status(404).json({ message: 'User not found' });
     console.log("user:",user);
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});


router.put('/update/job', verifyToken, async (req, res) => {
  try {
    const { occupation, company, income, jobLocation, experience } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      {
        $set: {
          occupation,
          company,
          income,
          jobLocation,
          experience,
        }
      },
      { new: true }
    );

    res.status(200).json({ message: 'Job details updated', user: updatedUser });
  } catch (err) {
    console.error("Error updating job details:", err);
    res.status(500).json({ error: 'Server error while updating job details' });
  }
});

router.put("/update/family", verifyToken, async (req, res) => {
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
});

router.put("/update/religion", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const updates = req.body;

    const updatedUser = await User.findByIdAndUpdate(userId, {
      religionAndCulture: updates,
    }, { new: true });

    res.json({ message: "Religion and cultural info updated", user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: "Server error while updating religion info" });
  }
});

router.put("/update/partner-preference", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    await User.findByIdAndUpdate(userId, { partnerPreference: req.body });
    res.json({ message: "Partner preference updated successfully" });
  } catch (err) {
    res.status(500).json({ error: "Something went wrong" });
  }
});

// PUT /api/auth/update/education
router.put("/update/education", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        educationDetails: {
          highestEducation: req.body.highestEducation,
          educationField: req.body.educationField,
          collegeName: req.body.collegeName,
          schoolName: req.body.schoolName,
          additionalQualifications: req.body.additionalQualifications,
        },
      },
      { new: true }
    );

    res.json({ message: "Education details updated", user: updatedUser });
  } catch (err) {
    console.error("Error updating education details:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/auth/update/other-info
router.put("/update/other-info", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        otherInformation: {
          hobbies: req.body.hobbies,
          interests: req.body.interests,
          languagesSpoken: req.body.languagesSpoken,
          anyDisability: req.body.anyDisability,
          aboutYourself: req.body.aboutYourself,
        },
      },
      { new: true }
    );

    res.json({ message: "Other information updated", user: updatedUser });
  } catch (err) {
    console.error("Error updating other information:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});


/*router.get("/search", async (req, res) => {
  try {
    const { gender, minAge, maxAge, religion, caste, city } = req.query;

    let filter = {};

    // gender
    if (gender) filter.gender = gender;

    // nested religion & caste
    if (religion)
      filter["religionCulture.religion"] = { $regex: religion, $options: "i" };

    if (caste)
      filter["religionCulture.caste"] = { $regex: caste, $options: "i" };

    // city
    if (city)
      filter.city = { $regex: city, $options: "i" };

    // fetch users
    const users = await User.find(filter).select(
      "-password -partnerPreference"
    );

    // AGE FILTER (DOB se)
    const filteredUsers = users.filter((user) => {
      if (!minAge || !maxAge) return true;

      const age = calculateAge(user.dob);
      return age >= Number(minAge) && age <= Number(maxAge);
    });

    res.json(filteredUsers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Search failed" });
  }
});*/

router.get("/search", async (req, res) => {

  console.log("SEARCH ROUTE HIT");  
  try {
    const { gender, minAge, maxAge, religion, caste, city } = req.query;

    console.log("SEARCH QUERY:", req.query);

    let filter = {};

    if (gender) filter.gender = gender;

    // Safe check for minAge & maxAge
    const min = parseInt(minAge);
    const max = parseInt(maxAge);
    if (!isNaN(min) && !isNaN(max)) {
      filter.dob = {
        $gte: new Date(new Date().getFullYear() - max, 0, 1),
        $lte: new Date(new Date().getFullYear() - min, 0, 1),
      };
    }

    if (religion) filter["religionCulture.religion"] = religion;
    if (caste) filter["religionCulture.caste"] = caste;
    if (city) filter.city = city;

     console.log("FILTER:", filter); 

    const users = await User.find(filter).limit(50);
    res.json(users);
  } catch (err) {
    console.error("SEARCH ERROR:", err); // 🔥 console.log error
    res.status(500).json({ message: "Search failed" });
  }
});




module.exports = router;





