const express = require('express');
const router = express.Router();
const FocusSession = require('../models/FocusSession');
const StudySession = require('../models/StudySession');
const Task = require('../models/Task');
const Note = require('../models/Note');
const { QuizAttempt } = require('../models/Quiz');
const Achievement = require('../models/Achievement');

// Helper to check and unlock achievements based on REAL metrics
async function evaluateAchievements(userId, stats) {
  const earned = [];

  const checks = [
    {
      key: 'first_session',
      title: 'First Study Session',
      description: 'Completed your very first focus study session!',
      icon: 'star',
      unlocked: stats.totalSessions >= 1,
    },
    {
      key: 'streak_7',
      title: '7-Day Study Streak',
      description: 'Maintained 7 consecutive days of focused learning!',
      icon: 'fire',
      unlocked: stats.currentStreak >= 7,
    },
    {
      key: 'streak_30',
      title: '30-Day Study Streak',
      description: 'A full month of relentless study discipline!',
      icon: 'crown',
      unlocked: stats.currentStreak >= 30,
    },
    {
      key: 'first_quiz',
      title: 'First Quiz Completed',
      description: 'Completed your first interactive knowledge quiz!',
      icon: 'check-circle',
      unlocked: stats.quizAttemptsCount >= 1,
    },
    {
      key: 'quiz_10',
      title: 'Quiz Master (10 Completed)',
      description: 'Tested active recall across 10 complete quizzes!',
      icon: 'award',
      unlocked: stats.quizAttemptsCount >= 10,
    },
    {
      key: 'notes_10',
      title: '10 Notes Created',
      description: 'Curated 10 organized study notes and summaries!',
      icon: 'book',
      unlocked: stats.notesCount >= 10,
    },
    {
      key: 'hours_100',
      title: '100 Hours Studied',
      description: 'Accumulated over 100 hours of deep academic focus!',
      icon: 'medal',
      unlocked: stats.totalHours >= 100,
    },
  ];

  for (const c of checks) {
    if (c.unlocked) {
      try {
        const ach = await Achievement.findOneAndUpdate(
          { userId, key: c.key },
          { key: c.key, title: c.title, description: c.description, icon: c.icon, userId },
          { upsert: true, new: true }
        );
        earned.push(ach);
      } catch {}
    }
  }

  const allUserAchievements = await Achievement.find({ userId });
  return allUserAchievements;
}

// GET /api/analytics/dashboard - Real study analytics calculated from database
router.get('/dashboard', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId || 'workspace';

    // 1. Calculate Real Study Hours from FocusSessions & StudySessions
    const focusSessions = await FocusSession.find({
      $or: [{ userId }, { userId: null }],
    });

    const studySessions = await StudySession.find({
      $or: [{ userId }, { userId: null }],
    });

    let totalSeconds = 0;
    let todaySeconds = 0;
    const studyDateSet = new Set();
    const subjectMinutesMap = {};

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    // Sum focus sessions
    focusSessions.forEach((fs) => {
      const durSec = fs.actualSeconds || (fs.actualDuration ? fs.actualDuration * 60 : 0);
      totalSeconds += durSec;

      const dateStr = (fs.startTime || fs.createdAt).toISOString().slice(0, 10);
      studyDateSet.add(dateStr);

      if (dateStr === todayStr) {
        todaySeconds += durSec;
      }

      const subj = fs.subject || 'General Study';
      subjectMinutesMap[subj] = (subjectMinutesMap[subj] || 0) + Math.round(durSec / 60);
    });

    // Sum study sessions
    studySessions.forEach((ss) => {
      const mins = ss.actualFocusedMinutes || 0;
      totalSeconds += mins * 60;
      if (ss.date === todayStr) {
        todaySeconds += mins * 60;
      }
      if (ss.date) studyDateSet.add(ss.date);

      const subj = ss.subject || 'General Study';
      subjectMinutesMap[subj] = (subjectMinutesMap[subj] || 0) + mins;
    });

    const totalHours = Number((totalSeconds / 3600).toFixed(1));
    const todayHours = Number((todaySeconds / 3600).toFixed(1));
    const completedSessions = focusSessions.filter((f) => f.status === 'completed').length;

    // 2. Real Tasks Completed
    const tasks = await Task.find({ $or: [{ userId }, { userId: null }] });
    const completedTasks = tasks.filter((t) => t.status === 'completed').length;

    // 3. Real Notes Count
    const notesCount = await Note.countDocuments({ $or: [{ userId }, { userId: null }] });

    // 4. Real Quiz Performance from QuizAttempts
    const quizAttempts = await QuizAttempt.find({ $or: [{ userId }, { userId: null }] });
    const quizAttemptsCount = quizAttempts.length;
    let averageAccuracy = 0;
    let bestScore = 0;
    let recentScore = 0;

    if (quizAttemptsCount > 0) {
      const sumAcc = quizAttempts.reduce((acc, q) => acc + q.accuracy, 0);
      averageAccuracy = Math.round(sumAcc / quizAttemptsCount);
      bestScore = Math.max(...quizAttempts.map((q) => q.accuracy));
      recentScore = quizAttempts[quizAttempts.length - 1].accuracy;
    }

    // 5. Calculate Real Consecutive Day Streak
    const sortedDates = Array.from(studyDateSet).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    let prevTime = 0;

    sortedDates.forEach((d) => {
      const t = new Date(d).getTime();
      if (!prevTime) {
        tempStreak = 1;
      } else {
        const diffDays = Math.round((t - prevTime) / (1000 * 3600 * 24));
        if (diffDays === 1) {
          tempStreak += 1;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      }
      prevTime = t;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
    });

    // Check if user studied today or yesterday for active streak
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yestStr = yesterday.toISOString().slice(0, 10);

    if (studyDateSet.has(todayStr) || studyDateSet.has(yestStr)) {
      currentStreak = Math.max(1, tempStreak);
    } else {
      currentStreak = 0;
    }

    // 6. Evaluate and get real achievements
    const achievements = await evaluateAchievements(userId, {
      totalHours,
      totalSessions: focusSessions.length + studySessions.length,
      currentStreak,
      quizAttemptsCount,
      notesCount,
    });

    // 7. Weekly 7-day breakdown (Mon-Sun)
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyHoursMap = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };

    focusSessions.forEach((fs) => {
      const d = new Date(fs.startTime || fs.createdAt);
      const dayName = weekDays[d.getDay()];
      const h = Number(((fs.actualSeconds || 0) / 3600).toFixed(1));
      weeklyHoursMap[dayName] = Number((weeklyHoursMap[dayName] + h).toFixed(1));
    });

    // Subject breakdown
    const subjectBreakdown = Object.entries(subjectMinutesMap).map(([subject, minutes]) => ({
      subject,
      hours: Number((minutes / 60).toFixed(1)),
      percentage: totalHours > 0 ? Math.round(((minutes / 60) / totalHours) * 100) : 0,
    }));

    return res.json({
      success: true,
      stats: {
        totalHours,
        todayHours,
        completedSessions,
        completedTasks,
        totalTasks: tasks.length,
        notesCount,
        currentStreak,
        longestStreak: Math.max(longestStreak, currentStreak),
        activeStudyDates: Array.from(studyDateSet),
        quiz: {
          attemptsCount: quizAttemptsCount,
          averageAccuracy,
          bestScore,
          recentScore,
        },
        weeklyStudyHours: weeklyHoursMap,
        subjectBreakdown,
        achievements,
      },
    });
  } catch (err) {
    console.error('Analytics dashboard error:', err);
    return res.status(500).json({ error: 'Failed to calculate analytics' });
  }
});

// GET /api/analytics/achievements
router.get('/achievements', async (req, res) => {
  try {
    const userId = req.query.userId || req.userId || 'workspace';
    const achievements = await Achievement.find({ userId }).sort({ unlockedAt: -1 });
    return res.json({ achievements });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch achievements' });
  }
});

module.exports = router;
