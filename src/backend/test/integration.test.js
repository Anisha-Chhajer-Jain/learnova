const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const mongoUri = process.env.CAMPUSMATE_TEST_MONGODB_URI;

test("authenticated API flows work with an isolated MongoDB test database", {
  skip: !mongoUri,
}, async () => {
  const databaseName = new URL(mongoUri).pathname.slice(1);
  if (!/^campusmate_test_[a-z0-9_-]+$/i.test(databaseName)) {
    throw new Error("Integration tests require a dedicated campusmate_test_* database.");
  }

  process.env.JWT_SECRET = "integration-only-secret-that-is-long-enough-123";
  const savedGeminiKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  const app = require("../src/app");
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  const server = app.listen(0);

  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const apiUrl = `http://127.0.0.1:${server.address().port}/api`;
    const send = async (path, { method = "GET", token, body } = {}) => fetch(`${apiUrl}${path}`, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const email = `student-${Date.now()}@example.edu`;
    const registration = await send("/auth/register", {
      method: "POST",
      body: { name: "Campus Student", email, password: "student-password-123" },
    });
    assert.equal(registration.status, 201);
    const { token, user } = await registration.json();
    assert.equal(user.email, email);
    assert.equal(user.passwordHash, undefined);
    assert.ok(token);
    assert.equal(user.preferences.dailyStudyGoalMinutes, 120);
    const preferenceResponse = await send("/auth/me", {
      method: "PATCH",
      token,
      body: {
        name: "Updated Student",
        preferences: { dailyStudyGoalMinutes: 180, weekStartsOn: "Sunday", defaultReminderMinutes: 10 },
      },
    });
    const preferenceBody = await preferenceResponse.json();
    assert.equal(preferenceResponse.status, 200, preferenceBody.message);
    const updatedProfile = preferenceBody.user;
    assert.equal(updatedProfile.name, "Updated Student");
    assert.equal(updatedProfile.preferences.dailyStudyGoalMinutes, 180);
    assert.equal(updatedProfile.preferences.weekStartsOn, "Sunday");
    assert.equal((await send("/auth/me", {
      method: "PATCH",
      token,
      body: { preferences: { dailyStudyGoalMinutes: 900 } },
    })).status, 400);
    const duplicateRegistration = await send("/auth/register", {
      method: "POST",
      body: { name: "Campus Student", email, password: "student-password-123" },
    });
    assert.equal(duplicateRegistration.status, 409);

    const profileResponse = await send("/auth/me", { token });
    assert.equal(profileResponse.status, 200);
    assert.equal((await profileResponse.json()).user.id, user.id);
    assert.equal((await send("/health", { token })).status, 200);

    const taskResponse = await send("/tasks", {
      method: "POST",
      token,
      body: {
        title: "Review biology",
        description: "Revise cell structure",
        priority: "High",
        dueDate: "2025-09-10",
        status: "pending",
      },
    });
    assert.equal(taskResponse.status, 201);
    const task = (await taskResponse.json()).task;

    const secondRegistration = await send("/auth/register", {
      method: "POST",
      body: { name: "Another Student", email: `other-${Date.now()}@example.edu`, password: "student-password-456" },
    });
    const secondToken = (await secondRegistration.json()).token;
    const crossAccountUpdate = await send(`/tasks/${task._id}`, {
      method: "PUT",
      token: secondToken,
      body: { title: "Changed by another student" },
    });
    assert.equal(crossAccountUpdate.status, 404);

    const updateResponse = await send(`/tasks/${task._id}`, {
      method: "PATCH",
      token,
      body: { status: "completed" },
    });
    assert.equal(updateResponse.status, 200);
    assert.equal((await updateResponse.json()).task.status, "completed");
    assert.equal((await send(`/tasks/${task._id}`, { method: "DELETE", token })).status, 204);

    const planResponse = await send("/study-sessions", {
      method: "POST",
      token,
      body: {
        title: "Cell review",
        subject: "Biology",
        date: "2025-09-10",
        startTime: "16:00",
        endTime: "17:00",
        notes: "",
      },
    });
    assert.equal(planResponse.status, 201);
    const overlappingSession = await send("/study-sessions", {
      method: "POST",
      token,
      body: {
        title: "Another session",
        subject: "Biology",
        date: "2025-09-10",
        startTime: "16:30",
        endTime: "17:30",
      },
    });
    assert.equal(overlappingSession.status, 409);

    const focusResponse = await send(`/study-sessions/${(await planResponse.clone().json()).studySession._id}/focus`, {
      method: "PATCH",
      token,
      body: { minutes: 25 },
    });
    assert.equal(focusResponse.status, 200);
    assert.equal((await focusResponse.json()).studySession.actualMinutes, 25);

    const completeResponse = await send(
      `/study-sessions/${(await planResponse.clone().json()).studySession._id}`,
      { method: "PATCH", token, body: { status: "completed" } },
    );
    assert.equal(completeResponse.status, 200);
    const completedSession = (await completeResponse.json()).studySession;
    assert.equal(completedSession.status, "completed");
    assert.equal(completedSession.actualMinutes, 25);

    const noteResponse = await send("/notes", {
      method: "POST",
      token,
      body: {
        title: "Cell structure",
        subject: "Biology",
        content: "The cell membrane controls what enters and leaves the cell.",
        attachments: [{
          id: "document:notes.pdf",
          name: "notes.pdf",
          mimeType: "application/pdf",
          kind: "document",
          uri: "file:///private/device/path/notes.pdf",
        }],
      },
    });
    assert.equal(noteResponse.status, 201);
    const savedNote = (await noteResponse.json()).note;
    assert.equal(savedNote.attachments[0].uri, undefined);
    assert.equal((await send("/notes", { token })).status, 200);

    const aiResponse = await send("/ai/tutor", {
      method: "POST",
      token,
      body: { question: "Explain cells" },
    });
    assert.equal(aiResponse.status, 503);
    const invalidPlanResponse = await send("/ai/study-plan", {
      method: "POST",
      token,
      body: { goal: "Rev", date: "2026-11-22", startTime: "16:00", availableMinutes: 30 },
    });
    assert.equal(invalidPlanResponse.status, 400);

    const passwordResponse = await send("/auth/password", {
      method: "PUT",
      token,
      body: { currentPassword: "student-password-123", newPassword: "new-student-password-456" },
    });
    assert.equal(passwordResponse.status, 200);
    const changedPasswordLogin = await send("/auth/login", {
      method: "POST",
      body: { email, password: "new-student-password-456" },
    });
    assert.equal(changedPasswordLogin.status, 200);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (savedGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = savedGeminiKey;
  }
});
