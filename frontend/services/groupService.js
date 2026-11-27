import api, { getApiErrorMessage } from "./api";
import { storage } from "../utils/storage";

const GROUPS_STORAGE_KEY = "learnova_local_study_groups";
const MESSAGES_STORAGE_KEY = "learnova_local_group_messages";
const RESOURCES_STORAGE_KEY = "learnova_local_group_resources";
const SESSIONS_STORAGE_KEY = "learnova_local_group_sessions";

// Initial seed data so the student immediately sees rich, realistic peer learning content
const DEFAULT_GROUPS = [
  {
    _id: "grp_1",
    id: "grp_1",
    name: "CS Algorithms & DS",
    description: "Daily LeetCode discussions, dynamic programming tricks, and tree algorithms.",
    subject: "Computer Science",
    category: "Programming",
    isPublic: true,
    membersCount: 18,
    inviteCode: "ALGO-2026",
    adminName: "Alex Rivera",
    unreadCount: 3,
    lastActivity: "10m ago",
    avatar: "laptop-code",
    color: "#6d5ce8",
    members: [
      { id: "u1", name: "Alex Rivera", role: "Admin", streak: 14, avatar: "user-tie" },
      { id: "u2", name: "Priya Sharma", role: "Member", streak: 9, avatar: "user-graduate" },
      { id: "u3", name: "David Chen", role: "Member", streak: 21, avatar: "user" },
    ],
  },
  {
    _id: "grp_2",
    id: "grp_2",
    name: "Calculus & Linear Algebra",
    description: "Multivariable calculus, matrix decompositions, and exam revision.",
    subject: "Mathematics",
    category: "Mathematics",
    isPublic: true,
    membersCount: 24,
    inviteCode: "CALC-MATH",
    adminName: "Elena Rostova",
    unreadCount: 0,
    lastActivity: "1h ago",
    avatar: "square-root-alt",
    color: "#4285f4",
    members: [
      { id: "u4", name: "Elena Rostova", role: "Admin", streak: 18, avatar: "user-astronaut" },
      { id: "u5", name: "Marcus Brody", role: "Member", streak: 7, avatar: "user" },
    ],
  },
  {
    _id: "grp_3",
    id: "grp_3",
    name: "Machine Learning Pioneers",
    description: "PyTorch implementations, Transformers, Neural Networks & paper discussions.",
    subject: "Artificial Intelligence",
    category: "Computer Science",
    isPublic: true,
    membersCount: 32,
    inviteCode: "AI-DEEP-42",
    adminName: "Sarah Connor",
    unreadCount: 1,
    lastActivity: "25m ago",
    avatar: "brain",
    color: "#8b5cf6",
    members: [
      { id: "u6", name: "Sarah Connor", role: "Admin", streak: 25, avatar: "user-ninja" },
    ],
  },
  {
    _id: "grp_4",
    id: "grp_4",
    name: "Medical Bio & Anatomy",
    description: "Human physiology, flashcards exchange, and weekly quiz preparation.",
    subject: "Biology",
    category: "Science",
    isPublic: false,
    membersCount: 12,
    inviteCode: "BIO-MED-99",
    adminName: "Dr. Ken Adams",
    unreadCount: 0,
    lastActivity: "Yesterday",
    avatar: "dna",
    color: "#168a68",
    members: [
      { id: "u7", name: "Dr. Ken Adams", role: "Admin", streak: 11, avatar: "user-md" },
    ],
  },
  {
    _id: "grp_5",
    id: "grp_5",
    name: "GRE & Gate Prep Club",
    description: "Vocabulary mnemonics, quant practice, and weekly timed mocks.",
    subject: "Competitive Exams",
    category: "Competitive Exams",
    isPublic: true,
    membersCount: 45,
    inviteCode: "GRE-CRACK",
    adminName: "Aarav Patel",
    unreadCount: 5,
    lastActivity: "5m ago",
    avatar: "award",
    color: "#f59e0b",
    members: [
      { id: "u8", name: "Aarav Patel", role: "Admin", streak: 30, avatar: "user" },
    ],
  },
];

const DEFAULT_MESSAGES = {
  grp_1: [
    {
      id: "msg_1",
      senderId: "u1",
      senderName: "Alex Rivera",
      text: "Welcome everyone! Tonight we are solving Dynamic Programming on trees at 7 PM.",
      timestamp: "Today at 2:15 PM",
      isMine: false,
    },
    {
      id: "msg_2",
      senderId: "u2",
      senderName: "Priya Sharma",
      text: "Awesome! I uploaded the formula sheet for recurrence relations in the Resources tab.",
      timestamp: "Today at 2:30 PM",
      isMine: false,
    },
    {
      id: "msg_3",
      senderId: "me",
      senderName: "You",
      text: "Thanks Priya! Looking forward to the practice session.",
      timestamp: "Today at 2:45 PM",
      isMine: true,
    },
  ],
};

const DEFAULT_RESOURCES = {
  grp_1: [
    {
      id: "res_1",
      title: "Tree DP Summary & Cheat Sheet",
      type: "pdf",
      size: "2.4 MB",
      uploadedBy: "Priya Sharma",
      date: "Nov 25, 2026",
      downloads: 14,
      link: "https://example.com/tree-dp.pdf",
    },
    {
      id: "res_2",
      title: "Time & Space Complexity Mindmap",
      type: "image",
      size: "1.1 MB",
      uploadedBy: "Alex Rivera",
      date: "Nov 24, 2026",
      downloads: 22,
      link: "https://example.com/complexity.png",
    },
    {
      id: "res_3",
      title: "NeetCode 150 Tracker Sheet",
      type: "link",
      size: "External Link",
      uploadedBy: "David Chen",
      date: "Nov 22, 2026",
      downloads: 38,
      link: "https://neetcode.io",
    },
  ],
};

const DEFAULT_SESSIONS = {
  grp_1: [
    {
      id: "sess_1",
      title: "DP Problem Solving Sprint",
      description: "Live walkthrough of House Robber III and Binary Tree Maximum Path Sum.",
      date: "Today",
      startTime: "7:00 PM",
      duration: "60 mins",
      host: "Alex Rivera",
      participantsCount: 8,
      status: "upcoming",
      isJoined: true,
    },
    {
      id: "sess_2",
      title: "Graph Traversal (BFS & DFS) Deep Dive",
      description: "Cycle detection, Topological sort, and Kahn's algorithm.",
      date: "Tomorrow",
      startTime: "6:30 PM",
      duration: "45 mins",
      host: "David Chen",
      participantsCount: 5,
      status: "upcoming",
      isJoined: false,
    },
  ],
};

// Helper to get local data safely
async function getStored(key, fallback) {
  try {
    const raw = await storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function saveStored(key, data) {
  try {
    await storage.setItem(key, JSON.stringify(data));
  } catch {}
}

export const groupService = {
  async getAllGroups() {
    try {
      const res = await api.get("/groups");
      if (res.data?.groups) return res.data.groups;
    } catch (e) {
      // fallback to stored/mock data
    }
    const local = await getStored(GROUPS_STORAGE_KEY, DEFAULT_GROUPS);
    return local;
  },

  async getMyGroups(userId) {
    const all = await this.getAllGroups();
    // In local mode, return groups user is member of (first 2 groups seeded as joined)
    return all.filter((g) => g.isJoined || g.id === "grp_1" || g.id === "grp_2");
  },

  async getDiscoverGroups(category = "All", search = "") {
    const all = await this.getAllGroups();
    return all.filter((g) => {
      const matchesCat = !category || category === "All" || g.category === category || g.subject === category;
      const matchesSearch = !search || g.name.toLowerCase().includes(search.toLowerCase()) || (g.description && g.description.toLowerCase().includes(search.toLowerCase()));
      return matchesCat && matchesSearch;
    });
  },

  async getGroupById(groupId) {
    const all = await this.getAllGroups();
    return all.find((g) => g.id === groupId || g._id === groupId) || all[0];
  },

  async createGroup({ name, description, subject, category, isPublic, maxMembers }) {
    const inviteCode = `${name.slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newGroup = {
      _id: `grp_${Date.now()}`,
      id: `grp_${Date.now()}`,
      name,
      description,
      subject: subject || "General",
      category: category || subject || "General Studies",
      isPublic: isPublic !== false,
      membersCount: 1,
      inviteCode,
      adminName: "You",
      unreadCount: 0,
      lastActivity: "Just now",
      avatar: "users",
      color: "#6d5ce8",
      isJoined: true,
      members: [{ id: "me", name: "You", role: "Admin", streak: 1, avatar: "user" }],
    };

    try {
      const res = await api.post("/groups", newGroup);
      if (res.data?.group) return res.data.group;
    } catch {}

    const all = await this.getAllGroups();
    all.unshift(newGroup);
    await saveStored(GROUPS_STORAGE_KEY, all);
    return newGroup;
  },

  async joinGroupWithCode(code) {
    const trimmed = code.trim().toUpperCase();
    const all = await this.getAllGroups();
    const found = all.find((g) => g.inviteCode?.toUpperCase() === trimmed);
    if (!found) {
      throw new Error("Invalid invite code. Please check and try again.");
    }
    found.isJoined = true;
    found.membersCount = (found.membersCount || 1) + 1;
    await saveStored(GROUPS_STORAGE_KEY, all);
    return found;
  },

  async joinGroupById(groupId) {
    const all = await this.getAllGroups();
    const group = all.find((g) => g.id === groupId || g._id === groupId);
    if (group) {
      group.isJoined = true;
      group.membersCount = (group.membersCount || 1) + 1;
      await saveStored(GROUPS_STORAGE_KEY, all);
      return group;
    }
    throw new Error("Group not found");
  },

  async getMessages(groupId) {
    const stored = await getStored(MESSAGES_STORAGE_KEY, DEFAULT_MESSAGES);
    return stored[groupId] || [];
  },

  async sendMessage(groupId, text, attachment = null) {
    const stored = await getStored(MESSAGES_STORAGE_KEY, DEFAULT_MESSAGES);
    const groupMsgs = stored[groupId] || [];
    const newMsg = {
      id: `msg_${Date.now()}`,
      senderId: "me",
      senderName: "You",
      text,
      attachment,
      timestamp: "Just now",
      isMine: true,
    };
    groupMsgs.push(newMsg);
    stored[groupId] = groupMsgs;
    await saveStored(MESSAGES_STORAGE_KEY, stored);
    return newMsg;
  },

  async deleteMessage(groupId, messageId) {
    const stored = await getStored(MESSAGES_STORAGE_KEY, DEFAULT_MESSAGES);
    if (stored[groupId]) {
      stored[groupId] = stored[groupId].filter((m) => m.id !== messageId);
      await saveStored(MESSAGES_STORAGE_KEY, stored);
    }
    return true;
  },

  async getResources(groupId) {
    const stored = await getStored(RESOURCES_STORAGE_KEY, DEFAULT_RESOURCES);
    return stored[groupId] || [];
  },

  async uploadResource(groupId, { title, type, link, size }) {
    const stored = await getStored(RESOURCES_STORAGE_KEY, DEFAULT_RESOURCES);
    const list = stored[groupId] || [];
    const newRes = {
      id: `res_${Date.now()}`,
      title,
      type: type || "pdf",
      size: size || "1.5 MB",
      uploadedBy: "You",
      date: "Today",
      downloads: 0,
      link: link || "https://example.com/notes",
    };
    list.unshift(newRes);
    stored[groupId] = list;
    await saveStored(RESOURCES_STORAGE_KEY, stored);
    return newRes;
  },

  async getSessions(groupId) {
    const stored = await getStored(SESSIONS_STORAGE_KEY, DEFAULT_SESSIONS);
    return stored[groupId] || [];
  },

  async createSession(groupId, { title, description, date, startTime, duration }) {
    const stored = await getStored(SESSIONS_STORAGE_KEY, DEFAULT_SESSIONS);
    const list = stored[groupId] || [];
    const newSess = {
      id: `sess_${Date.now()}`,
      title,
      description,
      date: date || "Today",
      startTime: startTime || "5:00 PM",
      duration: duration || "45 mins",
      host: "You",
      participantsCount: 1,
      status: "upcoming",
      isJoined: true,
    };
    list.push(newSess);
    stored[groupId] = list;
    await saveStored(SESSIONS_STORAGE_KEY, stored);
    return newSess;
  },

  async toggleJoinSession(groupId, sessionId) {
    const stored = await getStored(SESSIONS_STORAGE_KEY, DEFAULT_SESSIONS);
    const list = stored[groupId] || [];
    const session = list.find((s) => s.id === sessionId);
    if (session) {
      session.isJoined = !session.isJoined;
      session.participantsCount += session.isJoined ? 1 : -1;
      stored[groupId] = list;
      await saveStored(SESSIONS_STORAGE_KEY, stored);
      return session;
    }
    return null;
  },
};

export default groupService;
