import api from "./api";
import { storage } from "../utils/storage";

const FRIENDS_KEY = "learnova_local_friends";
const REQUESTS_KEY = "learnova_local_friend_requests";
const LEADERBOARD_KEY = "learnova_local_leaderboard";

const DEFAULT_FRIENDS = [
  {
    id: "f1",
    name: "Alex Rivera",
    username: "@arivera",
    avatar: "user-tie",
    streak: 14,
    weeklyHours: 18.5,
    totalHours: 142,
    points: 1850,
    status: "friends",
  },
  {
    id: "f2",
    name: "Priya Sharma",
    username: "@priyacodes",
    avatar: "user-graduate",
    streak: 21,
    weeklyHours: 24.0,
    totalHours: 210,
    points: 2400,
    status: "friends",
  },
  {
    id: "f3",
    name: "David Chen",
    username: "@dchen",
    avatar: "user-ninja",
    streak: 9,
    weeklyHours: 12.0,
    totalHours: 88,
    points: 1200,
    status: "friends",
  },
  {
    id: "f4",
    name: "Elena Rostova",
    username: "@elena_math",
    avatar: "user-astronaut",
    streak: 18,
    weeklyHours: 21.5,
    totalHours: 175,
    points: 2150,
    status: "friends",
  },
  {
    id: "f5",
    name: "Marcus Brody",
    username: "@mbrody",
    avatar: "user",
    streak: 7,
    weeklyHours: 8.5,
    totalHours: 54,
    points: 850,
    status: "friends",
  },
];

const DEFAULT_REQUESTS = [
  {
    id: "req_1",
    name: "Aarav Patel",
    username: "@aarav_prep",
    avatar: "user-md",
    streak: 12,
    mutualFriends: 3,
  },
  {
    id: "req_2",
    name: "Sophia Martinez",
    username: "@sophiam",
    avatar: "user",
    streak: 5,
    mutualFriends: 1,
  },
];

const GLOBAL_STUDENTS = [
  {
    id: "g1",
    name: "Liam O'Connor",
    username: "@liam_oc",
    avatar: "user-ninja",
    streak: 35,
    weeklyHours: 32.0,
    totalHours: 340,
    points: 3200,
  },
  {
    id: "g2",
    name: "Priya Sharma",
    username: "@priyacodes",
    avatar: "user-graduate",
    streak: 21,
    weeklyHours: 24.0,
    totalHours: 210,
    points: 2400,
  },
  {
    id: "g3",
    name: "Elena Rostova",
    username: "@elena_math",
    avatar: "user-astronaut",
    streak: 18,
    weeklyHours: 21.5,
    totalHours: 175,
    points: 2150,
  },
  {
    id: "me",
    name: "You",
    username: "@you",
    avatar: "user",
    streak: 15,
    weeklyHours: 19.5,
    totalHours: 130,
    points: 1950,
    isCurrentUser: true,
  },
  {
    id: "g4",
    name: "Alex Rivera",
    username: "@arivera",
    avatar: "user-tie",
    streak: 14,
    weeklyHours: 18.5,
    totalHours: 142,
    points: 1850,
  },
  {
    id: "g5",
    name: "Kenji Sato",
    username: "@kenji",
    avatar: "user",
    streak: 11,
    weeklyHours: 15.0,
    totalHours: 120,
    points: 1500,
  },
  {
    id: "g6",
    name: "David Chen",
    username: "@dchen",
    avatar: "user-ninja",
    streak: 9,
    weeklyHours: 12.0,
    totalHours: 88,
    points: 1200,
  },
];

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

export const socialService = {
  async getFriends() {
    return await getStored(FRIENDS_KEY, DEFAULT_FRIENDS);
  },

  async getFriendRequests() {
    return await getStored(REQUESTS_KEY, DEFAULT_REQUESTS);
  },

  async sendFriendRequest(usernameOrEmail) {
    const clean = usernameOrEmail.trim().toLowerCase();
    const friends = await this.getFriends();
    const newFriend = {
      id: `f_${Date.now()}`,
      name: clean.startsWith("@") ? clean.slice(1) : clean,
      username: clean.startsWith("@") ? clean : `@${clean}`,
      avatar: "user",
      streak: 1,
      weeklyHours: 2.0,
      totalHours: 10,
      points: 200,
      status: "pending",
    };
    friends.push(newFriend);
    await saveStored(FRIENDS_KEY, friends);
    return newFriend;
  },

  async acceptFriendRequest(requestId) {
    const requests = await this.getFriendRequests();
    const req = requests.find((r) => r.id === requestId);
    if (req) {
      const friends = await this.getFriends();
      friends.push({
        ...req,
        weeklyHours: 10.0,
        totalHours: 40,
        points: 1000,
        status: "friends",
      });
      const updatedReqs = requests.filter((r) => r.id !== requestId);
      await Promise.all([
        saveStored(FRIENDS_KEY, friends),
        saveStored(REQUESTS_KEY, updatedReqs),
      ]);
      return true;
    }
    return false;
  },

  async rejectFriendRequest(requestId) {
    const requests = await this.getFriendRequests();
    const updated = requests.filter((r) => r.id !== requestId);
    await saveStored(REQUESTS_KEY, updated);
    return true;
  },

  async getLeaderboard({ period = "weekly", scope = "friends" } = {}) {
    let pool = scope === "friends" ? [...DEFAULT_FRIENDS] : [...GLOBAL_STUDENTS];

    // Ensure current user is in the list
    if (!pool.some((u) => u.isCurrentUser || u.id === "me")) {
      pool.push({
        id: "me",
        name: "You",
        username: "@you",
        avatar: "user",
        streak: 15,
        weeklyHours: 19.5,
        totalHours: 130,
        points: 1950,
        isCurrentUser: true,
      });
    }

    // Sort by hours or points depending on period
    if (period === "monthly") {
      pool.sort((a, b) => (b.totalHours || 0) - (a.totalHours || 0));
    } else {
      pool.sort((a, b) => (b.weeklyHours || 0) - (a.weeklyHours || 0));
    }

    return pool.map((item, index) => ({
      ...item,
      rank: index + 1,
    }));
  },
};

export default socialService;
