/*controllers/notificationController.js*/
const Notification = require('../models/Notification');
const User = require('../models/User');


 exports.notification = async (req, res) =>{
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
};

exports.markNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    await Notification.updateMany(
      { recipientId: userId, isRead: false },
      { $set: { isRead: true } }
    );
    res.json({ message: 'Notifications marked as read' });
  } catch (err) {
    console.error('Error marking notifications as read:', err);
    res.status(500).json({ message: 'Server error' });
  }
};


exports.respondToInterest = async (req, res) => {
  const { id } = req.params;
  const { action } = req.body;
  const userId = req.user.userId;

  try {
    // Find the original notification
    const notification = await Notification.findById(id).populate('senderId');
    if (!notification) return res.status(404).json({ message: 'Notification not found' });

    // Find the responder user
    const responder = await User.findById(userId);

    // Decide status text
    const statusText = action === 'accept' ? 'accepted' : 'rejected';

    // Create a new notification to sender that their interest was responded to
    await Notification.create({
      senderId: userId,
      recipientId: notification.senderId._id,
      type: 'response',
      message: `Your interest has been ${statusText} by ${responder.userId}`,
      extra: {
        status: statusText,
      },
    });

    // Update the original notification to reflect the status and change type/message
    notification.status = action;
    notification.type = 'response';
    notification.message = `You have ${statusText} ${responder.userId}`;
    notification.extra = { status: statusText };

    await notification.save();

    // Send single response
    res.json({ message: `Interest ${statusText}` });
  } catch (err) {
    console.error('Error responding to interest:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

