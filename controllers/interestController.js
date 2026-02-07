const Notification = require('../models/Notification');

exports.sendInterest = async (req, res) => {
  try {
    
    const { recipientId } = req.body;
    
     if (!recipientId) {
  return res.status(400).json({ message: 'Recipient ID is required' });
}

     

    const notification = new Notification({
      senderId: req.user.userId,
      recipientId,
      type: 'interest',
      message: 'User sent you an interest',
      extra: {
        status: 'pending'},
    });
   

    await notification.save();

    res.status(201).json({ message: 'Interest sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

