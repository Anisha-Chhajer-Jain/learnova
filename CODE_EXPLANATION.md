# Learnova – Code Explanation Guide

This guide explains how the **Learnova** project works in simple, clear language so you can explain every part of the app during a college practical, viva, or technical interview.

---

## 1. Project Architecture

Learnova is a full-stack mobile and web study planner built with two main parts:

1. **Frontend (`frontend/`)**: Built with **React Native**, **Expo**, and **Expo Router**. It handles the user interface, navigation, local storage, notifications, and Deep Focus timer.
2. **Backend (`backend/`)**: Built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. It handles user accounts, JWT authentication, and saving/loading study data from MongoDB Atlas.

```text
React Native / Expo App (Frontend)
        │
        │  HTTP requests with Axios (JWT token in Authorization header)
        ▼
Express.js REST API (Backend - port 5000)
        │
        │  Mongoose Models & Queries
        ▼
MongoDB Atlas Database
```

---

## 2. Folder Structure

### Backend (`backend/`)
- `server.js` — Starts the Express server, configures CORS & JSON parsing, connects to MongoDB, and mounts all API routes.
- `config/env.js` — Loads `.env` variables (`PORT`, `MONGODB_URI`, `JWT_SECRET`).
- `config/db.js` — Connects to MongoDB Atlas using Mongoose.
- `middleware/auth.js` — Checks the `Bearer <token>` header and attaches `req.userId` for protected routes.
- `models/` — Mongoose schemas:
  - `User.js` (user account, hashed password, preferences)
  - `Task.js` (to-do assignments)
  - `Note.js` (study notes & attachments)
  - `StudySession.js` (planned timetable sessions)
  - `FocusSession.js` (deep focus sessions & actual focused duration)
- `routes/` — Express API endpoints (`auth.js`, `tasks.js`, `notes.js`, `studySessions.js`, `focusSessions.js`, `upload.js`).

### Frontend (`frontend/`)
- `app/` — Expo Router screens (each file becomes a route):
  - `_layout.jsx` — Root layout wrapping the app in `AuthProvider` and `FocusProvider`, plus route protection.
  - `(tabs)/_layout.jsx` — Bottom tab bar (`Home`, `Planner`, `Focus`, `Tasks`, `Notes`, `Profile`).
  - `(tabs)/home.jsx`, `planner.jsx`, `focus.jsx`, `tasks.jsx`, `notes.jsx`, `profile.jsx` — Main app screens.
  - `focus-session.jsx` — Full-screen distraction-free countdown & completion screen (outside `(tabs)` so the tab bar stays hidden).
  - `focus-stats.jsx` — Focus analytics, 7-day bar chart, streaks, and history.
  - `auth/` — Login, Register, and Forgot Password screens.
  - `map.jsx` — Nearby study places screen using `expo-location` and OpenStreetMap.
- `context/` — `AuthContext.jsx` (login/logout/session restore) and `FocusContext.jsx` (global focus timer state).
- `services/` — `api.js` (Axios setup), `focusNotifications.js`, `focusStorage.js` (offline queue & local stats).
- `utils/` — `storage.js` (SecureStore on mobile, localStorage on web), `dates.js`, `locationService.js`, `focusFeedback.js`.
- `hooks/` — `useRemoteList.js` (reusable CRUD list hook) and `useFocusTimer.js`.
- `components/` — Reusable UI (`AppDialog.jsx`, `FeedbackPanel.jsx`, `RecordFormModal.jsx`, `ScreenHeader.jsx`, `FocusCircularTimer.jsx`).

---

## 3. How React Native Connects to the Backend

In `frontend/services/api.js`, an Axios instance is created with `baseURL`:
- On **Web**, it uses `http://localhost:5000/api`.
- On **Android**, it checks the Expo dev server host IP (for physical devices over Wi-Fi) or falls back to `http://10.0.2.2:5000/api` (for Android Emulator).
- If `EXPO_PUBLIC_API_URL` is set in `frontend/.env`, that address is used directly.

An Axios request interceptor automatically reads the saved JWT token before every request and attaches:
```text
Authorization: Bearer <token>
```

---

## 4. How Authentication & JWT Tokens Work

1. **Register / Login**: The user submits their email and password to `/api/auth/register` or `/api/auth/login`.
2. **Password Hashing**: `User.js` hashes passwords using `bcryptjs` before saving to MongoDB, so plain-text passwords are never stored.
3. **JWT Generation**: On valid login, `backend/routes/auth.js` signs a JWT containing the user's ID (`{ id: user._id }`) with `JWT_SECRET` (valid for 7 days).
4. **Token Storage (`frontend/utils/storage.js`)**:
   - On **Android / iOS**, the token is stored securely using `expo-secure-store`.
   - On **Web**, `SecureStore` is not supported, so `storage.js` automatically uses `localStorage`.
5. **Session Restoration (`AuthContext.jsx`)**: When the app starts, it reads the saved token and calls `GET /api/auth/me` to verify it. If the server returns `401 Unauthorized`, the stored token is cleared and the user is sent to `/auth/login`.

---

## 5. How MongoDB Stores Data

MongoDB stores JSON-like documents inside collections (`users`, `tasks`, `notes`, `studysessions`, `focussessions`). Mongoose schemas enforce field types, defaults, and required fields. Each user's focus sessions are linked via `userId` and protected by `authMiddleware` so users can only read or modify their own records.

---

## 6. How the Study Planner Works

- In `frontend/app/(tabs)/planner.jsx`, the `useRemoteList` hook loads scheduled study sessions from `/api/study-sessions`.
- Users can create, edit, or delete sessions with a subject, topic/goal, date, start/end time, category, and priority.
- Tapping **Start Focus** on any planned session opens the Focus Setup screen with the subject, goal, planned duration, and `studySessionId` pre-filled.
- When a linked focus session completes, the backend updates `actualFocusedMinutes` and (if enabled) marks the planner session as `completed`. Exiting early records focused minutes without marking the planner session complete.

---

## 7. How the Deep Focus Timer Works

Instead of relying only on `setInterval` (which pauses or drifts when the app goes to the background), `FocusContext.jsx` uses **timestamps**:
- When a session starts, it saves `startTimestamp` and `expectedEndTimestamp = Date.now() + plannedMinutes * 60000` to `AsyncStorage`.
- Remaining time is always `expectedEndTimestamp - Date.now()`.
- If the user pauses, the remaining milliseconds are saved in `pausedRemainingMs`.
- When the app returns from the background (`AppState`) or restarts, it compares `Date.now()` with `expectedEndTimestamp` and updates the countdown immediately.
- **Offline Support**: Completed or interrupted sessions are saved locally first and queued in `learnova_focus_sync_queue`. When internet returns, `syncPendingFocusSessions()` sends them to `/api/focus-sessions`, using `clientSessionId` to prevent duplicates.

---

## 8. How Notifications Work

- `frontend/services/focusNotifications.js` uses `expo-notifications`.
- On Android, it creates dedicated notification channels (`focus-sessions` and `study-reminders`).
- When a focus session or break starts, it cancels any old focus notification ID first (so duplicates never build up) and schedules one notification for the expected end time.
- If the user denies notification permission, the timer continues working normally without crashing.

---

## 9. Native Features Used

- **Location & Maps (`map.jsx`, `locationService.js`)**: Uses `expo-location` (foreground permission only) to show current coordinates and search nearby libraries/study cafes via OpenStreetMap Overpass API.
- **Haptics (`focusFeedback.js`)**: Uses `expo-haptics` for tactile feedback on timer start, pause, and completion.
- **Network Detection (`focusStorage.js`)**: Uses `expo-network` to check connectivity before syncing queued focus sessions.
- **Android Hardware Back Control (`focus-session.jsx`)**: Uses React Native's `BackHandler` to warn before leaving an active focus session.

*(Note: Learnova currently focuses on study planning, notes, tasks, maps, and Deep Focus Mode; no external AI API key or AI endpoint is active in this codebase.)*
