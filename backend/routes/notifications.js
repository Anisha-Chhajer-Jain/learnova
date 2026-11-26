const express = require('express');
const Notification = require('../models/Notification');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Protect all notification routes with JWT auth
router.use(authMiddleware);

const DEFAULT_NOTIFICATION_PREFS = {
  assignmentReminders: true,
  examReminders: true,
  overdueNotifications: true,
  examPrepReminders: true,
  soundEnabled: true,
  vibrationEnabled: true,
  assignmentTimings: ['24h', '3h', '30m'],
  examTimings: ['7d', '3d', '1d', '1h'],
  preferredTime: '09:00',
};

// GET /api/notifications - list user's notifications and unread count
router.get('/', async (req, res) => {
  try {
    const filter = { userId: req.userId };
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }

    const notifications = await Notification.find(filter)
      .sort({ scheduledFor: -1, createdAt: -1 })
      .limit(100);

    const unreadCount = await Notification.countDocuments({
      userId: req.userId,
      isRead: false,
    });

    return res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Fetch notifications error:', err);
    return res.status(500).json({ message: 'Failed to load notifications' });
  }
});

// POST /api/notifications - create or deduplicate a notification record
router.post('/', async (req, res) => {
  try {
    const {
      dedupeKey,
      title,
      description,
      category,
      type,
      relatedId,
      relatedType,
      scheduledFor,
    } = req.body || {};

    if (!title || typeof title !== 'string') {
      return res.status(400).json({ message: 'Notification title is required' });
    }

    const resolvedKey =
      dedupeKey || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const existing = await Notification.findOne({
      userId: req.userId,
      dedupeKey: resolvedKey,
    });

    if (existing) {
      return res.status(200).json({ notification: existing, deduplicated: true });
    }

    const notification = new Notification({
      userId: req.userId,
      dedupeKey: resolvedKey,
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() : '',
      category: ['assignment', 'exam', 'overdue', 'completed'].includes(category)
        ? category
        : 'assignment',
      type: type || 'general',
      relatedId: relatedId || null,
      relatedType: ['task', 'studySession'].includes(relatedType) ? relatedType : null,
      scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
    });

    await notification.save();
    return res.status(201).json({ notification });
  } catch (err) {
    console.error('Create notification error:', err);
    return res.status(500).json({ message: 'Failed to save notification' });
  }
});

// PATCH /api/notifications/read-all - mark all as read
router.patch('/read-all', async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.userId, isRead: false },
      { $set: { isRead: true } },
    );
    return res.json({ success: true });
  } catch (err) {
    console.error('Read all notifications error:', err);
    return res.status(500).json({ message: 'Failed to mark notifications as read' });
  }
});

// PATCH /api/notifications/:id/read - mark one notification as read
router.patch('/:id/read', async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { isRead: true } },
      { new: true },
    );
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    return res.json({ notification });
  } catch (err) {
    console.error('Mark notification read error:', err);
    return res.status(400).json({ message: 'Failed to update notification' });
  }
});

// DELETE /api/notifications/:id - delete single notification
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!deleted) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error('Delete notification error:', err);
    return res.status(400).json({ message: 'Failed to delete notification' });
  }
});

// DELETE /api/notifications - clear all notifications for user
router.delete('/', async (req, res) => {
  try {
    await Notification.deleteMany({ userId: req.userId });
    return res.json({ success: true });
  } catch (err) {
    console.error('Clear notifications error:', err);
    return res.status(500).json({ message: 'Failed to clear notifications' });
  }
});

// GET /api/notifications/preferences
router.get('/preferences', async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('preferences');
    const saved = user?.preferences?.notifications || {};
    return res.json({
      preferences: { ...DEFAULT_NOTIFICATION_PREFS, ...saved },
    });
  } catch (err) {
    console.error('Get notification preferences error:', err);
    return res.status(500).json({ message: 'Failed to load notification preferences' });
  }
});

// PUT /api/notifications/preferences
router.put('/preferences', async (req, res) => {
  try {
    const nextPrefs = {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...(req.body || {}),
    };

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: { 'preferences.notifications': nextPrefs } },
      { new: true },
    ).select('preferences');

    return res.json({
      preferences: { ...DEFAULT_NOTIFICATION_PREFS, ...(user?.preferences?.notifications || nextPrefs) },
    });
  } catch (err) {
    console.error('Save notification preferences error:', err);
    return res.status(500).json({ message: 'Failed to save notification preferences' });
  }
});

module.exports = router;
