# CampusMate

CampusMate is a student companion built with Expo and React Native. It helps students plan assignments, organise study sessions and notes, and use optional phone tools from one app.

## What is included

- **Assignments:** create, filter, complete, and remove tasks.
- **Study planner:** plan sessions by date and time.
- **Notes:** search and edit notes, copy or share text, and link local photos or documents.
- **AI Study Buddy:** ask a tutor question, summarize notes, or practise with a quiz using Gemini.
- **Profile and sign-in:** create an account, sign in, and sign out.
- **Phone tools:** capture a note photo, look up nearby libraries, choose a classmate to text, use the clipboard, and share text or files.
- **Reminders:** schedule or cancel local study notifications.
- **Connection status:** check internet access and the CampusMate API.
- **Study documents:** import, open, share, and remove local PDF, text, Word, or PowerPoint files. Each file is limited to 20 MB.

Local photos and document contents stay on the phone. Notes sync only attachment names and file types, not local file paths or file contents. AI requests send the text you enter to the CampusMate API and Google Gemini; avoid sending private information.

## Requirements

- Node.js 20 or newer and npm.
- MongoDB, running locally or available through a MongoDB connection string.
- An Android emulator or Expo Go for mobile development.
- A Gemini API key to use AI tools. The rest of the app works without it.

## Start the backend

Open a terminal at the project root and install the server packages from `src/backend`:

```powershell
Set-Location src/backend
npm install
Copy-Item .env.example .env
```

Edit `src/backend/.env` and set `MONGODB_URI` and a private, random `JWT_SECRET` with at least 32 characters. Add `GEMINI_API_KEY` to enable the AI routes. Keep `.env` private; it is ignored by Git.

Run the API:

```powershell
npm run dev
```

The API listens on port `5000` by default. It provides account, assignment, study-plan, note, and AI routes under `/api`. The health route is `/api/health` and requires a signed-in user.

## Start the mobile app

From the project root, install the Expo packages:

```powershell
npm install
```

The `src/.env.example` template points Android emulators at `http://10.0.2.2:5000/api`. Copy it to a root `.env` file if you want to configure a different API address:

```powershell
Copy-Item src/.env.example .env
```

For a physical phone, set `EXPO_PUBLIC_API_URL` to the backend computer's reachable LAN address. Both devices must be on the same network. Use HTTPS for a deployed backend.

Start Expo:

```powershell
npx expo start
```

Use the Expo CLI to open the Android emulator or scan the QR code with Expo Go. Camera, location, contacts, and notifications require a real device or a compatible development build to fully test.

## Tests and checks

Run the backend validation and API tests from the project root:

```powershell
Set-Location src/backend
npm test
```

The MongoDB integration test is skipped unless `CAMPUSMATE_TEST_MONGODB_URI` points to a dedicated database named `campusmate_test_*`. It clears only that database when it finishes. For example:

```powershell
$env:CAMPUSMATE_TEST_MONGODB_URI = "mongodb://127.0.0.1:27017/campusmate_test_local"
npm test
```

Return to the project root to check Expo package compatibility and produce an Android JavaScript bundle:

```powershell
Set-Location ..\..
npx expo install --check
npx expo export --platform android
```

## Build an Android APK

An APK can be built with an Expo Application Services account. Sign in to EAS, then run:

```powershell
npx eas-cli build --platform android --profile preview
```

The `preview` profile in `eas.json` requests an installable APK. EAS needs Android signing credentials; the build is not produced by the JavaScript export command.

## Project layout

All application, backend, and test source code and app assets live under `src/`:

- `src/App.js` — app providers, splash-screen lifecycle, and root navigation.
- `src/screens/`, `src/navigation/`, `src/components/`, and `src/context/` — mobile app UI and shared logic.
- `src/features/` — camera, location, contacts, clipboard, sharing, notifications, network, and file tools.
- `src/backend/src/models/`, `src/backend/src/routes/`, and `src/backend/src/services/` — API and MongoDB implementation.
- `src/backend/test/` — backend unit, API, and MongoDB integration tests.
- `src/assets/` — icons, splash images, and favicon.

The root `App.js` and `index.js` are small Expo bootstrap files. Expo and npm configuration files (`app.json`, `package.json`, `eas.json`) stay at the project root because the build tools expect them there.
