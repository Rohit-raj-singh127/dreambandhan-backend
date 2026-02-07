// index.js
require('dotenv').config(); // This line must be at the top of the file
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const interestRoutes = require("./routes/interestRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
//const authRoutes = require("./routes/authRoutes");
//const uploadRoute = require('./routes/profileUpload');
const adminRoutes = require("./routes/adminRoutes");

 
const app = express();


app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:3000",  // Your frontend domain
  credentials: true,               // Allow credentials (cookies)
}));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Connection Error:", err));

app.use("/api/auth", authRoutes);
app.use("/api/user", profileRoutes);
app.use("/api/interest", interestRoutes);
app.use("/api/notification", notificationRoutes);
app.use("/api/admin", adminRoutes);

app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});
