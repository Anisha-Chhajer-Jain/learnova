const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

process.env.JWT_SECRET = "test-only-secret-that-is-long-enough-123456";
const app = require("../src/app");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test("private endpoints reject requests without a bearer token", async () => {
  for (const path of ["/health", "/auth/me", "/tasks", "/study-sessions", "/notes", "/ai/tutor"]) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 401, `${path} should require authentication`);
  }
});

test("private endpoints reject malformed bearer tokens", async () => {
  const response = await fetch(`${baseUrl}/tasks`, {
    headers: { Authorization: "Bearer not-a-valid-token" },
  });
  assert.equal(response.status, 401);
});

test("registration validates input before accessing the database", async () => {
  const response = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "S", email: "not-an-email", password: "short" }),
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).message, /name between/);
});

test("invalid login payload uses a generic authentication error", async () => {
  const response = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "invalid", password: "password" }),
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, "Email or password is incorrect.");
});

test("unknown API routes return a JSON 404", async () => {
  const response = await fetch(`${baseUrl}/does-not-exist`);
  assert.equal(response.status, 404);
  assert.match((await response.json()).message, /route was not found/);
});
