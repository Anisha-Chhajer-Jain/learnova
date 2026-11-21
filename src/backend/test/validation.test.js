const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Task = require("../src/models/Task");
const Note = require("../src/models/Note");
const StudyPlan = require("../src/models/StudyPlan");
const User = require("../src/models/User");
const { cleanAttachmentList, isDateOnly, isEmail, isTime } = require("../src/utils/validation");

test("date and time helpers accept valid values and reject impossible ones", () => {
  assert.equal(isDateOnly("2024-02-29"), true);
  assert.equal(isDateOnly("2025-02-29"), false);
  assert.equal(isDateOnly("2025-13-01"), false);
  assert.equal(isTime("23:59"), true);
  assert.equal(isTime("24:00"), false);
  assert.equal(isTime("8:30"), false);
});

test("email helper accepts a trimmed email address", () => {
  assert.equal(isEmail(" student@example.edu "), true);
  assert.equal(isEmail("not-an-email"), false);
});

test("attachment validation keeps safe metadata and drops local device paths", () => {
  assert.deepEqual(cleanAttachmentList([{
    id: "photo:note-123.jpg",
    name: "note-123.jpg",
    mimeType: "image/jpeg",
    kind: "photo",
    uri: "file:///private/device/path/note-123.jpg",
  }]), [{
    id: "photo:note-123.jpg",
    name: "note-123.jpg",
    mimeType: "image/jpeg",
    kind: "photo",
  }]);
  assert.throws(() => cleanAttachmentList(new Array(11).fill({
    id: "file",
    name: "notes.pdf",
    mimeType: "application/pdf",
    kind: "document",
  })), /at most 10/);
});

test("note documents keep attachment metadata without persisting local file URIs", async () => {
  const note = new Note({
    user: new mongoose.Types.ObjectId(),
    title: "Class notes",
    content: "Important lecture notes",
    attachments: [{
      id: "document:notes.pdf",
      name: "notes.pdf",
      mimeType: "application/pdf",
      kind: "document",
      uri: "file:///private/device/path/notes.pdf",
    }],
  });
  await note.validate();
  assert.equal(note.attachments[0].uri, undefined);
  assert.equal(note.attachments[0].name, "notes.pdf");
});

test("assignment schema rejects an impossible calendar date", () => {
  const task = new Task({
    title: "Study",
    dueDate: "2025-02-29",
  });
  assert.match(task.validateSync().errors.dueDate.message, /real date/);
});

test("study plan schema rejects an end time before its start time", async () => {
  const plan = new StudyPlan({
    subject: "Biology",
    date: "2025-09-10",
    startTime: "16:00",
    endTime: "15:30",
  });
  await assert.rejects(plan.validate(), /End time must be later/);
});

test("password hashing stores a verifiable hash instead of the original password", async () => {
  const password = "campusmate-password";
  const passwordHash = await User.hashPassword(password);
  const user = new User({
    name: "Student",
    email: "student@example.edu",
    passwordHash,
  });
  assert.notEqual(passwordHash, password);
  assert.equal(await user.checkPassword(password), true);
  assert.equal(await user.checkPassword("wrong-password"), false);
});
