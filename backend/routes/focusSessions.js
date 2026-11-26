const express = require('express');
const mongoose = require('mongoose');
const FocusSession = require('../models/FocusSession');
const StudySession = require('../models/StudySession');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Protect all focus-session endpoints with JWT auth
router.use(authMiddleware);

function toDayKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeStreaks(completedSessions) {
  const daySet = new Set();
  for (const s of completedSessions) {
    const key = toDayKey(s.endTime || s.startTime);
    if (key) daySet.add(key);
  }
  if (daySet.size === 0) return { currentStreak: 0, bestStreak: 0 };

  const sortedDays = Array.from(daySet).sort();
  let bestStreak = 1;
  let running = 1;

  for (let i = 1; i < sortedDays.length; i += 1) {
    const prev = new Date(`${sortedDays[i - 1]}T00:00:00`);
    const curr = new Date(`${sortedDays[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak counts backwards from today or yesterday
  const today = new Date();
  const todayKey = toDayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayKey = toDayKey(yesterday);

  let currentStreak = 0;
  let cursor = null;
  if (daySet.has(todayKey)) {
    cursor = new Date(`${todayKey}T00:00:00`);
  } else if (daySet.has(yesterdayKey)) {
    cursor = new Date(`${yesterdayKey}T00:00:00`);
  }

  while (cursor && daySet.has(toDayKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak, bestStreak };
}

async function syncLinkedStudySession(studySessionId, actualMinutes, markCompleted) {
  if (!studySessionId || !mongoose.Types.ObjectId.isValid(studySessionId)) return;
  const studySession = await StudySession.findById(studySessionId);
  if (!studySession) return;

  const added = Math.max(0, Number(actualMinutes) || 0);
  studySession.actualFocusedMinutes = (studySession.actualFocusedMinutes || 0) + added;
  if (markCompleted) {
    studySession.status = 'completed';
  }
  await studySession.save();
}

// POST /api/focus-sessions - create or deduplicate focus session
router.post('/', async (req, res) => {
  try {
    const {
      clientSessionId,
      studySessionId,
      subject,
      task,
      plannedDuration,
      actualDuration,
      actualSeconds,
      breakDuration,
      startTime,
      endTime,
      status,
      strictModeEnabled,
      markPlannerComplete,
    } = req.body || {};

    const parsedPlanned = Number(plannedDuration);
    if (!Number.isFinite(parsedPlanned) || parsedPlanned < 1 || parsedPlanned > 480) {
      return res.status(400).json({ message: 'plannedDuration must be between 1 and 480 minutes' });
    }

    if (!startTime || Number.isNaN(new Date(startTime).getTime())) {
      return res.status(400).json({ message: 'A valid startTime is required' });
    }

    const allowedStatuses = ['active', 'paused', 'completed', 'interrupted'];
    const resolvedStatus = allowedStatuses.includes(status) ? status : 'active';
    const resolvedClientId = String(clientSessionId || `srv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

    // Deduplicate by (userId, clientSessionId) to prevent duplicate records during offline sync
    const existing = await FocusSession.findOne({
      userId: req.userId,
      clientSessionId: resolvedClientId,
    });

    if (existing) {
      return res.status(200).json({ focusSession: existing, deduplicated: true });
    }

    const parsedActual = Math.max(0, Number(actualDuration) || 0);
    const parsedSeconds = Math.max(0, Math.round(Number(actualSeconds) || parsedActual * 60));

    const validStudySessionId =
      studySessionId && mongoose.Types.ObjectId.isValid(studySessionId) ? studySessionId : null;

    const focusSession = new FocusSession({
      userId: req.userId,
      clientSessionId: resolvedClientId,
      studySessionId: validStudySessionId,
      subject: typeof subject === 'string' && subject.trim() ? subject.trim() : 'General Study',
      task: typeof task === 'string' ? task.trim() : '',
      plannedDuration: Math.round(parsedPlanned),
      actualDuration: parsedActual,
      actualSeconds: parsedSeconds,
      breakDuration: Math.min(60, Math.max(1, Math.round(Number(breakDuration) || 5))),
      startTime: new Date(startTime),
      endTime: endTime ? new Date(endTime) : null,
      status: resolvedStatus,
      strictModeEnabled: Boolean(strictModeEnabled),
    });

    await focusSession.save();

    if (validStudySessionId && resolvedStatus === 'completed') {
      await syncLinkedStudySession(validStudySessionId, parsedActual, Boolean(markPlannerComplete));
    } else if (validStudySessionId && resolvedStatus === 'interrupted') {
      // Never mark planner session complete on early exit, only record focused minutes
      await syncLinkedStudySession(validStudySessionId, parsedActual, false);
    }

    return res.status(201).json({ focusSession });
  } catch (err) {
    console.error('Create focus session error:', err);
    return res.status(500).json({ message: 'Failed to create focus session' });
  }
});

// GET /api/focus-sessions - list authenticated user's focus sessions
router.get('/', async (req, res) => {
  try {
    const filter = { userId: req.userId };
    if (req.query.studySessionId && mongoose.Types.ObjectId.isValid(req.query.studySessionId)) {
      filter.studySessionId = req.query.studySessionId;
    }

    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const focusSessions = await FocusSession.find(filter)
      .sort({ startTime: -1 })
      .limit(limit);

    return res.json({ focusSessions });
  } catch (err) {
    console.error('Fetch focus sessions error:', err);
    return res.status(500).json({ message: 'Failed to fetch focus sessions' });
  }
});

// GET /api/focus-sessions/stats - computed analytics for authenticated user
router.get('/stats', async (req, res) => {
  try {
    const sessions = await FocusSession.find({ userId: req.userId }).sort({ startTime: -1 });

    const finishedSessions = sessions.filter((s) => s.status === 'completed' || s.status === 'interrupted');
    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const interruptedSessions = sessions.filter((s) => s.status === 'interrupted');

    const totalFocusedMinutes = finishedSessions.reduce(
      (sum, s) => sum + (Number(s.actualDuration) || 0),
      0,
    );

    const averageSessionDuration = finishedSessions.length
      ? Math.round(totalFocusedMinutes / finishedSessions.length)
      : 0;

    const longestSessionMinutes = finishedSessions.reduce(
      (max, s) => Math.max(max, Number(s.actualDuration) || 0),
      0,
    );

    const todayKey = toDayKey(new Date());
    const dailyFocusMinutes = finishedSessions
      .filter((s) => toDayKey(s.endTime || s.startTime) === todayKey)
      .reduce((sum, s) => sum + (Number(s.actualDuration) || 0), 0);

    // Build 7-day breakdown
    const dayTotals = new Map();
    const dailyBreakdown = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toDayKey(d);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      dayTotals.set(key, { date: key, label, minutes: 0 });
    }

    for (const s of finishedSessions) {
      const key = toDayKey(s.endTime || s.startTime);
      if (key && dayTotals.has(key)) {
        dayTotals.get(key).minutes += Number(s.actualDuration) || 0;
      }
    }

    let weeklyFocusMinutes = 0;
    for (const entry of dayTotals.values()) {
      entry.minutes = Math.round(entry.minutes);
      weeklyFocusMinutes += entry.minutes;
      dailyBreakdown.push(entry);
    }

    // Subject-wise focus time
    const subjectMap = new Map();
    for (const s of finishedSessions) {
      const subj = s.subject || 'General Study';
      if (!subjectMap.has(subj)) {
        subjectMap.set(subj, { subject: subj, minutes: 0, sessions: 0, completed: 0 });
      }
      const item = subjectMap.get(subj);
      item.minutes += Number(s.actualDuration) || 0;
      item.sessions += 1;
      if (s.status === 'completed') item.completed += 1;
    }

    const subjectStats = Array.from(subjectMap.values())
      .map((item) => ({ ...item, minutes: Math.round(item.minutes) }))
      .sort((a, b) => b.minutes - a.minutes);

    const { currentStreak, bestStreak } = computeStreaks(completedSessions);

    return res.json({
      stats: {
        totalSessions: finishedSessions.length,
        completedSessions: completedSessions.length,
        interruptedSessions: interruptedSessions.length,
        totalFocusedMinutes: Math.round(totalFocusedMinutes),
        averageSessionDuration,
        dailyFocusMinutes: Math.round(dailyFocusMinutes),
        weeklyFocusMinutes: Math.round(weeklyFocusMinutes),
        longestSessionMinutes: Math.round(longestSessionMinutes),
        currentStreak,
        bestStreak,
        dailyBreakdown,
        subjectStats,
      },
    });
  } catch (err) {
    console.error('Focus stats error:', err);
    return res.status(500).json({ message: 'Failed to compute focus statistics' });
  }
});

// PATCH /api/focus-sessions/:id/complete
router.patch('/:id/complete', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid focus session ID' });
    }

    const session = await FocusSession.findOne({ _id: req.params.id, userId: req.userId });
    if (!session) {
      return res.status(404).json({ message: 'Focus session not found' });
    }

    if (session.status === 'completed') {
      return res.json({ focusSession: session });
    }

    const actualDuration = Math.max(
      0,
      Number(req.body?.actualDuration ?? session.plannedDuration) || session.plannedDuration,
    );
    const actualSeconds = Math.max(
      0,
      Math.round(Number(req.body?.actualSeconds ?? actualDuration * 60)),
    );

    session.status = 'completed';
    session.actualDuration = actualDuration;
    session.actualSeconds = actualSeconds;
    session.endTime = req.body?.endTime ? new Date(req.body.endTime) : new Date();
    await session.save();

    if (session.studySessionId) {
      await syncLinkedStudySession(
        session.studySessionId,
        actualDuration,
        Boolean(req.body?.markPlannerComplete),
      );
    }

    return res.json({ focusSession: session });
  } catch (err) {
    console.error('Complete focus session error:', err);
    return res.status(500).json({ message: 'Failed to complete focus session' });
  }
});

// PATCH /api/focus-sessions/:id/interrupt
router.patch('/:id/interrupt', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid focus session ID' });
    }

    const session = await FocusSession.findOne({ _id: req.params.id, userId: req.userId });
    if (!session) {
      return res.status(404).json({ message: 'Focus session not found' });
    }

    if (session.status === 'interrupted' || session.status === 'completed') {
      return res.json({ focusSession: session });
    }

    const actualDuration = Math.max(0, Number(req.body?.actualDuration) || 0);
    const actualSeconds = Math.max(0, Math.round(Number(req.body?.actualSeconds ?? actualDuration * 60)));

    session.status = 'interrupted';
    session.actualDuration = actualDuration;
    session.actualSeconds = actualSeconds;
    session.endTime = req.body?.endTime ? new Date(req.body.endTime) : new Date();
    await session.save();

    // Never mark linked StudySession complete on early exit
    if (session.studySessionId && actualDuration > 0) {
      await syncLinkedStudySession(session.studySessionId, actualDuration, false);
    }

    return res.json({ focusSession: session });
  } catch (err) {
    console.error('Interrupt focus session error:', err);
    return res.status(500).json({ message: 'Failed to interrupt focus session' });
  }
});

module.exports = router;
