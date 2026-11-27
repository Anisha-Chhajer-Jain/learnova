import { storage } from "../utils/storage";

const CHALLENGES_STORAGE_KEY = "learnova_user_challenges";

const ALL_CHALLENGES = [
  {
    id: "ch_7day",
    title: "7-Day Consistency Challenge",
    subtitle: "Study every day for 7 consecutive days",
    description: "Build unstoppable study habits. Complete your daily study goal for 7 consecutive days to earn the prestigious Streak Master badge.",
    durationDays: 7,
    dailyGoalMins: 45,
    rewardBadge: "Streak Master",
    rewardIcon: "medal",
    badgeColor: "#f59e0b",
    participantsCount: 1420,
    rules: [
      "Study at least 45 minutes every day.",
      "Track your focus sessions using the Learnova Focus Timer.",
      "No missed days allowed to maintain streak.",
    ],
  },
  {
    id: "ch_30day",
    title: "30-Day Deep Focus Challenge",
    subtitle: "Maintain a consistent study routine for 30 days",
    description: "The ultimate student endurance challenge. Log 60 minutes of deep study every day for 30 days and transform your academic performance.",
    durationDays: 30,
    dailyGoalMins: 60,
    rewardBadge: "Deep Focus Titan",
    rewardIcon: "crown",
    badgeColor: "#6d5ce8",
    participantsCount: 890,
    rules: [
      "Study at least 60 minutes every day.",
      "Review your flashcards and summaries.",
      "Earn the ultimate Diamond Learner badge on completion.",
    ],
  },
  {
    id: "ch_revision",
    title: "Daily Revision Challenge",
    subtitle: "14 days of spaced repetition revision",
    description: "Solidify your memory. Dedicate 30 minutes every evening to reviewing previous lecture notes and flashcards.",
    durationDays: 14,
    dailyGoalMins: 30,
    rewardBadge: "Memory Architect",
    rewardIcon: "brain",
    badgeColor: "#168a68",
    participantsCount: 650,
    rules: [
      "30 minutes of revision per day.",
      "Review notes in the Notes tab.",
      "Complete quick self-quizzes.",
    ],
  },
  {
    id: "ch_earlybird",
    title: "Early Bird Morning Sprint",
    subtitle: "7 days of morning study before 8:00 AM",
    description: "Start before the world wakes up. Study for 40 minutes before 8 AM for 7 days in a row.",
    durationDays: 7,
    dailyGoalMins: 40,
    rewardBadge: "Early Riser",
    rewardIcon: "sun",
    badgeColor: "#f97316",
    participantsCount: 420,
    rules: [
      "Complete study session before 8:00 AM.",
      "40 minutes minimum session length.",
    ],
  },
];

const INITIAL_USER_CHALLENGES = {
  ch_7day: {
    joined: true,
    startDate: "Nov 23, 2026",
    completedDays: [1, 2, 3], // days 1, 2, 3 done
    currentDay: 4,
    isCompleted: false,
  },
};

async function getStored(key, fallback) {
  try {
    const raw = await storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

async function saveStored(key, data) {
  try {
    await storage.setItem(key, JSON.stringify(data));
  } catch {}
}

export const challengeService = {
  async getAllChallenges() {
    return ALL_CHALLENGES;
  },

  async getUserChallenges() {
    const userChallenges = await getStored(CHALLENGES_STORAGE_KEY, INITIAL_USER_CHALLENGES);
    return ALL_CHALLENGES.map((ch) => {
      const userState = userChallenges[ch.id];
      const joined = !!userState?.joined;
      const completedDaysCount = userState?.completedDays?.length || 0;
      const progressPercent = Math.min(
        100,
        Math.round((completedDaysCount / ch.durationDays) * 100)
      );

      return {
        ...ch,
        isJoined: joined,
        completedDaysCount,
        progressPercent,
        remainingDays: Math.max(0, ch.durationDays - completedDaysCount),
        currentDay: userState?.currentDay || 1,
        isCompleted: userState?.isCompleted || completedDaysCount >= ch.durationDays,
      };
    });
  },

  async getChallengeById(id) {
    const all = await this.getUserChallenges();
    return all.find((c) => c.id === id) || all[0];
  },

  async joinChallenge(id) {
    const userChallenges = await getStored(CHALLENGES_STORAGE_KEY, INITIAL_USER_CHALLENGES);
    userChallenges[id] = {
      joined: true,
      startDate: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      completedDays: [1], // day 1 initialized as started/completed
      currentDay: 2,
      isCompleted: false,
    };
    await saveStored(CHALLENGES_STORAGE_KEY, userChallenges);
    return this.getChallengeById(id);
  },

  async markDayComplete(id, dayNumber) {
    const userChallenges = await getStored(CHALLENGES_STORAGE_KEY, INITIAL_USER_CHALLENGES);
    if (!userChallenges[id]) return null;

    const days = new Set(userChallenges[id].completedDays || []);
    days.add(dayNumber);
    userChallenges[id].completedDays = Array.from(days);

    const challenge = ALL_CHALLENGES.find((c) => c.id === id);
    if (challenge && userChallenges[id].completedDays.length >= challenge.durationDays) {
      userChallenges[id].isCompleted = true;
    }

    await saveStored(CHALLENGES_STORAGE_KEY, userChallenges);
    return this.getChallengeById(id);
  },
};

export default challengeService;
