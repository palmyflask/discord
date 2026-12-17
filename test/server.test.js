const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { io: connectSocket } = require("socket.io-client");
const { createServer } = require("../src/server");

let fixture;
let baseUrl;
let cookie;

before(async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "guild-test-"));
  fixture = createServer({ databasePath: path.join(directory, "guild.sqlite") });
  await new Promise((resolve) => fixture.server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${fixture.server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => fixture.io.close(resolve));
  fixture.db.close();
  await fs.rm(path.dirname(fixture.db.name), { recursive: true, force: true });
});

async function api(route, options = {}) {
  return fetch(`${baseUrl}${route}`, {
    ...options,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
}

test("serves the browser app and real-time client", async () => {
  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Guild — community chat/);

  const socketClient = await fetch(`${baseUrl}/socket.io/socket.io.js`);
  assert.equal(socketClient.status, 200);
});

test("requires a session and registers an account with an initial channel", async () => {
  const unauthorized = await api("/api/channels");
  assert.equal(unauthorized.status, 401);

  const response = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "test_user", password: "a-very-safe-password" })
  });
  assert.equal(response.status, 201);
  cookie = response.headers.get("set-cookie").split(";")[0];
  assert.equal((await response.json()).user.username, "test_user");

  const channels = await api("/api/channels");
  assert.deepEqual((await channels.json()).channels.map((channel) => channel.name), ["general"]);
});

test("rejects duplicate or weak accounts and invalid credentials", async () => {
  const duplicate = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "TEST_USER", password: "a-very-safe-password" })
  });
  assert.equal(duplicate.status, 409);

  const weak = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ username: "new_user", password: "short" })
  });
  assert.equal(weak.status, 400);

  const badLogin = await api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username: "test_user", password: "wrong-password" })
  });
  assert.equal(badLogin.status, 401);
});

test("broadcasts new messages to signed-in channel members in real time", async () => {
  const socket = connectSocket(baseUrl, {
    extraHeaders: { Cookie: cookie },
    transports: ["websocket"],
    reconnection: false
  });
  try {
    await new Promise((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("connect_error", reject);
    });
    const { channels } = await (await api("/api/channels")).json();
    const channelId = channels[0].id;
    await new Promise((resolve, reject) => {
      socket.timeout(2000).emit("join-channel", channelId, (error, response) => {
        if (error) reject(error);
        else if (response.error) reject(new Error(response.error));
        else resolve();
      });
    });
    const received = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out waiting for live message.")), 2000);
      socket.once("message", (message) => {
        clearTimeout(timer);
        resolve(message);
      });
    });
    const sent = await api("/api/messages", {
      method: "POST",
      body: JSON.stringify({ channelId, content: "A live hello" })
    });
    assert.equal(sent.status, 201);
    assert.equal((await received).content, "A live hello");
  } finally {
    socket.disconnect();
  }
});

test("creates channels and persists bounded messages", async () => {
  const channelResponse = await api("/api/channels", {
    method: "POST",
    body: JSON.stringify({ name: "project-chat" })
  });
  assert.equal(channelResponse.status, 201);
  const { channel } = await channelResponse.json();

  const messageResponse = await api("/api/messages", {
    method: "POST",
    body: JSON.stringify({ channelId: channel.id, content: "Hello, everyone!" })
  });
  assert.equal(messageResponse.status, 201);

  const historyResponse = await api(`/api/messages?channel=${channel.id}`);
  const { messages } = await historyResponse.json();
  assert.equal(messages.length, 1);
  assert.equal(messages[0].content, "Hello, everyone!");
  assert.equal(messages[0].username, "test_user");
  assert.ok(Number.isFinite(Date.parse(messages[0].createdAt)));

  const invalidMessage = await api("/api/messages", {
    method: "POST",
    body: JSON.stringify({ channelId: channel.id, content: " " })
  });
  assert.equal(invalidMessage.status, 400);
});
