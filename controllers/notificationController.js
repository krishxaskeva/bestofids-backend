const Notification = require('../models/Notification');

/** Admin: list notifications, newest first */
exports.list = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    const data = notifications.map((n) => ({
      id: n._id.toString(),
      message: n.message,
      eventType: n.eventType,
      read: !!n.read,
      createdAt: n.createdAt,
    }));
    res.json({ success: true, data });
  } catch (error) {
    console.error('Error in notifications list:', error.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Admin: unread count */
exports.unreadCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ read: false });
    res.json({ success: true, count });
  } catch (error) {
    console.error('Error in notifications unreadCount:', error.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/** Admin: mark all as read */
exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ read: false }, { $set: { read: true } });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error in notifications markAllRead:', error.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
