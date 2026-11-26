# Learnova

Learnova is a study planner app for keeping assignments, study sessions, and class notes together. It is built with Expo and React Native. A small Express and MongoDB server saves a student's account and study data.

## What you can do

- Add assignments, set deadlines, and mark work as complete.
- Plan study sessions in day, week, month, or all-session views; overlapping times are flagged before saving.
- Mark sessions complete, track focused minutes with a timer that can resume after the app is backgrounded, and review today's and this week's study time.
- Set session reminders on Android and iOS. Browser notifications are not supported.
- Generate a study schedule from a goal and add the suggested sessions to the planner.
- Save profile preferences for a daily study goal, week start, and default session reminder.
- View cached tasks, notes, and study sessions offline; supported creates, edits, and deletes are queued on the device and retried when connectivity returns.
- Write, search, copy, and share class notes.
- Take a photo of handwritten notes or save a study document on your phone.
- Set local study reminders and check your internet connection.
- Ask the AI tutor a question, summarize notes, or make a practice quiz.

Camera, location, and contacts are only used when you open the matching tool and grant permission. Photos and documents stay on the phone. The server stores attachment names and types, not local file paths or file contents. AI text is sent to the server and Google Gemini, so don't include private information.

## Run it locally

You need Node.js 20 or newer, npm, and MongoDB. Android development works with Expo Go or an Android emulator.

### 1. Set up and start the server

Open a terminal in the project folder and install the server packages:

```powershell
Set-Location src/backend
npm install
Copy-Item .env.example .env
```

Open `src/backend/.env` and set:

- `MONGODB_URI` to your MongoDB connection string.
- `JWT_SECRET` to a private, random string at least 32 characters long.
- `GEMINI_API_KEY` if you want to use the AI tools.

Start the server. Keep this terminal open:

```powershell
npm run dev
```

The API runs on port `5000`. You can also start it from the project root with `npm run api`.

### 2. Start the app

Open a second terminal in the project folder:

```powershell
npm install
npm run web -- --port 8082
```

Open `http://localhost:8082` in your browser. The browser app connects to the API at `http://localhost:5000/api` by default. Android emulators use `http://10.0.2.2:5000/api`; that address is in `src/.env.example`. For a real phone, copy `src/.env.example` to `.env` in the project root and set `EXPO_PUBLIC_API_URL` to the computer's local network address. Make sure both devices are on the same Wi-Fi.

Use `npm run android` to open the Android app in an emulator, or `npm start` to open the Expo developer menu and choose a platform. Some phone features need a real device or a development build.

Run Expo through these npm scripts or with `npx expo`; `npm expo` is not valid npm syntax.

On a web browser, sign-in data is stored in browser local storage so the demo can work there. On Android and iOS, the sign-in token is stored using the phone's secure storage. Do not use the browser version on a shared computer.

## How the pieces fit together

When the app opens, `src/App.js` sets up the shared app state and navigation. The screens under `src/screens/` show assignments, the planner, notes, and the dashboard. The screens under `src/features/` handle phone tools such as the camera and document picker.

When a student signs in, `src/context/AuthContext.js` saves the session token securely. `src/services/api.js` adds that token to API requests. Assignment, planner, and note screens use `src/hooks/useRemoteList.js` to load and save their data. It also keeps a local copy of each list so it can still be shown if the server is temporarily unreachable. Small shared helpers, such as date formatting, live in `src/utils/`.

The server lives under `src/backend/`. Routes check the signed-in user, models describe the MongoDB records, and `src/backend/src/services/gemini.js` sends AI requests to Gemini. The AI key stays on the server; it is not included in the mobile app.

The native feature inventory, permission behavior, and reminder setup are documented in [`src/docs/00.device_features.md`](./src/docs/00.device_features.md), [`src/docs/01.permissions.md`](./src/docs/01.permissions.md), and [`src/docs/02.notifications.md`](./src/docs/02.notifications.md).

## Run the tests

From `src/backend`:

```powershell
npm test
```

This runs the API and validation tests. The MongoDB integration test only runs when `CAMPUSMATE_TEST_MONGODB_URI` points to a separate database whose name begins with `campusmate_test_`. The test deletes that test database when it finishes; don't point it at personal or production data.

```powershell
$env:CAMPUSMATE_TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/campusmate_test_local"
npm test
```

To check the Expo packages and create an Android JavaScript bundle, return to the project root:

```powershell
Set-Location ..\..
npx expo install --check
npx expo export --platform android
```

The export is not an APK. To request an installable APK, sign in to Expo Application Services and run this from the project root:

```powershell
npx eas-cli build --platform android --profile preview
```

## Where to look

- `src/screens/` — app screens.
- `src/components/` — UI pieces used by more than one screen.
- `src/context/` — shared sign-in and media state.
- `src/features/` — native phone tools.
- `src/hooks/` — reusable app behavior, including API-backed lists.
- `src/utils/` — small helpers used in different parts of the app.
- `src/services/` and `src/theme/` — API setup and shared colors.
- `src/backend/src/routes/` — API endpoints.
- `src/backend/src/models/` — MongoDB data shapes.
- `src/backend/test/` — backend tests.
- `src/assets/` — app icons and splash images.

Expo expects a few startup and configuration files, such as `App.js`, `index.js`, `app.json`, and `package.json`, at the project root. The actual app, backend, and test source is under `src/`.
