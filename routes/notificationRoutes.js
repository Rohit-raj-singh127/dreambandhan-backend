const express = require('express');
const router = express.Router();
const { notification, respondToInterest, markNotificationsAsRead } = require('../controllers/notificationController');
const {verifyToken} = require('../middleware/authMiddleware');

router.get('/notifications', verifyToken, notification);
router.post('/:id/respond', verifyToken, respondToInterest);
router.post('/mark-as-read', verifyToken, markNotificationsAsRead);

module.exports = router;
