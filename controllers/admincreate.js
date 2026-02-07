const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/User"); // apna user model ka path

mongoose.connect("mongodb://127.0.0.1:27017/matrimonial");

const createAdmin = async () => {

    const existingAdmin = await User.findOne({
    $or: [
      { email: "admin@dreambandhan.com" },
      { userId: "ADMIN001" }
    ]
  });

  if (existingAdmin) {
    console.log("⚠️ Admin already exists in database");
    process.exit();
  }
  const hashedPassword = await bcrypt.hash("Admin@123", 10);

  const adminUser = new User({
    fullName: "Admin",
    email: "admin@dreambandhan.com",
    password: hashedPassword,
    profileImage: "",
    userId: "ADMIN001",
    role: "admin",
    familyBackground: {}
  });

  await adminUser.save();
  console.log("✅ Admin created successfully");
  process.exit();
};

createAdmin();
