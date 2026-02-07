const express = require('express');
const router = express.Router();
const { sendInterest,interestAccepet  } = require('../controllers/interestController');
const { respondToInterest  } = require('../controllers/notificationController');

const {verifyToken} = require('../middleware/authMiddleware');



router.post('/interests', verifyToken, sendInterest );
router.post('/interests/accept', verifyToken, respondToInterest );

module.exports = router;
