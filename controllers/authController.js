const User = require("../models/User");
const TempUser = require("../models/TempUser");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const generateUserId = require('../utils/generateUserId');
const calculateAge = require("../utils/calculateAge");

// setup transporter once

const OTP_EXPIRY = 5 * 60 * 1000; // 5 minutes

// Email setup
const transporter = nodemailer.createTransport({

  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Send OTP Route
exports.sendOtp = async (req, res) => {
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
      text: 
      `Hello,

Your DreamBandhan verification OTP is: ${otp}

This code is valid for 5 minutes.
Please do not share it with anyone.

– Team DreamBandhan`,
    });
    res.json({ message: "OTP sent successfully." });
  } catch (err) {
    console.error("Email error:", err);
    res.status(500).json({ message: "Failed to send OTP." });
  }
};

// Register Route
exports.register = async (req, res) => {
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
    lookingFor,
    otp,
  } = req.body;

  const temp = await TempUser.findOne({ email });
  if (!temp) return res.status(400).json({ message: "No OTP requested for this email." });

  if (Date.now() > temp.otpExpires) {
    await TempUser.deleteOne({ email });
    return res.status(400).json({ message: "OTP expired. Please request a new one." });
  }

  if (!otp) {
  return res.status(400).json({ message: "OTP is required" });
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
    lookingFor,
    userId
  });

  try {
    await newUser.save();
    await TempUser.deleteOne({ email });

    const token = jwt.sign({ userId: newUser._id,UserId:newUser.userId}, process.env.JWT_SECRET, { expiresIn: "7d" });
    
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",            // set to true in production (with HTTPS)
      sameSite: 'Strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
   res.status(201).json({ message: 'User registered successfully' });

  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Error registering user" });
  }
};



// POST /api/login
exports.login = async (req, res) => {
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
      { userId: user._id, UserId: user.userId,role: user.role},
       process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Send success response
    res.cookie("token", token, {
      httpOnly: true,             // JS access nahi kar sakta
      secure: process.env.NODE_ENV === "production" ,               // HTTPS=true only
      sameSite: 'Strict',         // CSRF protection https="strict"
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
res.json({ message: "Login successful", user: { userId: user._id, email: user.email ,role: user.role
  },
  isAdmin: user.role === "admin" });


  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
};

// Logout Route
exports.logout = async (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: false, // Set to true in production with HTTPS
    sameSite: 'Strict'
  });
  return res.status(200).json({ message: 'Logged out successfully' });
};


exports.searchUsers = async (req, res) => {
  console.log("SEARCH ROUTE HIT");

  try {
    const { gender, minAge, maxAge, religion, caste, city } = req.query;

    let filter = {};

    // 🔒 logged-in user ko exclude karo
    filter._id = { $ne: req.user.userId };


    const isValid = (val) =>
      val && typeof val === "string" && val.trim().length > 0 && val !== "undefined";

    // -------- GENDER --------
    if (isValid(gender)) {
      filter.gender = { $regex: gender.trim(), $options: "i" };
    }

    // -------- AGE / DOB --------
    if (minAge && maxAge) {
      const min = parseInt(minAge);
      const max = parseInt(maxAge);

      if (!isNaN(min) && !isNaN(max)) {
        const today = new Date();

        const maxDob = new Date(today.getFullYear() - min, 11, 31, 23, 59, 59);
        const minDob = new Date(today.getFullYear() - max, 0, 1, 0, 0, 0);

        filter.dob = { $gte: minDob, $lte: maxDob };
      }
    }

    // -------- RELIGION / CASTE / CITY --------
    if (isValid(religion)) {
      filter["religionCulture.religion"] = { $regex: religion.trim(), $options: "i" };
    }

    if (isValid(caste)) {
      filter["religionCulture.caste"] = { $regex: caste.trim(), $options: "i" };
    }

    if (isValid(city)) {
      filter.city = { $regex: city.trim(), $options: "i" };
    }

    console.log("FINAL SEARCH FILTER:", filter);

    const users = await User.find(filter).limit(50);

    return res.status(200).json(users);

  } catch (err) {
    console.error("SEARCH ERROR:", err);
    res.status(500).json({ message: "Search failed" });
  }
};

