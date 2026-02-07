const express = require('express');
const router = express.Router();
const { sendOtp, register, login, logout,searchUsers } = require('../controllers/authController');
//const verifyToken = require('../middleware/authMiddleware');
//const isAdmin = require("../middleware/authMiddleware");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

router.post('/send-otp', sendOtp);
router.post('/register', register);
router.post('/login', login);
router.get('/logout', logout);
router.get("/search", verifyToken, searchUsers);


module.exports = router;
