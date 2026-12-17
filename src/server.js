const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const express = require("express");
const Database = require("better-sqlite3");
const { Server } = require("socket.io");

const SESSION_COOKIE = "guild_session";
const SESSION_DAYS = 7;
const MAX_MESSAGE_LENGTH = 2000;

function hash(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function sessionFromCookie(header = "") {
  const entry = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(SESSION_COOKIE.length + 1));
  } catch {
    return null;
  }
}

function createServer({ databasePath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "guild.sqlite") } = {}) {
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  const db = new Database(databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS channels (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL COLLATE NOCASE UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      channel_id INTEGER NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS messages_channel_id_id ON messages(channel_id, id);
    CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);
  `);
  db.prepare("INSERT OR IGNORE INTO channels (name) VALUES (?)").run("general");

  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);
  const secureCookie = process.env.NODE_ENV === "production";

  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(express.json({ limit: "16kb" }));
  app.use("/api", (req, res, next) => {
    if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
      const origin = req.get("origin");
      if (origin && origin !== `${req.protocol}://${req.get("host")}`) {
        return res.status(403).json({ error: "Cross-origin request rejected." });
      }
    }
    next();
  });

  function userForToken(token) {
    if (!token) return null;
    return db.prepare(`
      SELECT users.id, users.username
      FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(hash(token), Date.now()) || null;
  }

  function requireUser(req, res, next) {
    const user = userForToken(sessionFromCookie(req.get("cookie")));
    if (!user) return res.status(401).json({ error: "Please sign in." });
    req.user = user;
    next();
  }

  function issueSession(userId, res) {
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .run(hash(token), userId, expiresAt);
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: secureCookie,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
    });
  }

  const findUser = db.prepare("SELECT id, username, password_hash, password_salt FROM users WHERE username = ?");
  const registerUser = db.transaction((username, passwordHash, passwordSalt) => {
    const isFirstUser = db.prepare("SELECT COUNT(*) AS count FROM users").get().count === 0;
    const result = db.prepare("INSERT INTO users (username, password_hash, password_salt) VALUES (?, ?, ?)")
      .run(username, passwordHash, passwordSalt);
    if (isFirstUser) db.prepare("INSERT OR IGNORE INTO channels (name) VALUES (?)").run("general");
    return result.lastInsertRowid;
  });

  app.post("/api/auth/register", async (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      return res.status(400).json({ error: "Username must be 3–24 letters, numbers, or underscores." });
    }
    if (password.length < 10 || password.length > 128) {
      return res.status(400).json({ error: "Password must be between 10 and 128 characters." });
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = await new Promise((resolve, reject) => {
      crypto.scrypt(password, salt, 64, (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey.toString("hex"));
      });
    });
    let userId;
    try {
      userId = registerUser(username, passwordHash, salt);
    } catch (error) {
      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({ error: "That username is already taken." });
      }
      throw error;
    }
    issueSession(userId, res);
    res.status(201).json({ user: { id: userId, username } });
  });

  app.post("/api/auth/login", async (req, res) => {
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const user = findUser.get(username);
    if (!user || password.length > 128) return res.status(401).json({ error: "Invalid username or password." });
    const passwordHash = await new Promise((resolve, reject) => {
      crypto.scrypt(password, user.password_salt, 64, (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey.toString("hex"));
      });
    });
    const actual = Buffer.from(passwordHash, "hex");
    const expected = Buffer.from(user.password_hash, "hex");
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
      return res.status(401).json({ error: "Invalid username or password." });
    }
    issueSession(user.id, res);
    res.json({ user: { id: user.id, username: user.username } });
  });

  app.post("/api/auth/logout", requireUser, (req, res) => {
    const token = sessionFromCookie(req.get("cookie"));
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hash(token));
    res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: secureCookie, sameSite: "lax", path: "/" });
    res.status(204).end();
  });

  app.get("/api/me", requireUser, (req, res) => res.json({ user: req.user }));
  app.get("/api/channels", requireUser, (_req, res) => {
    res.json({ channels: db.prepare("SELECT id, name FROM channels ORDER BY name").all() });
  });
  app.post("/api/channels", requireUser, (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim().toLowerCase() : "";
    if (!/^[a-z0-9-]{2,32}$/.test(name)) {
      return res.status(400).json({ error: "Channel names must be 2–32 lowercase letters, numbers, or hyphens." });
    }
    try {
      const result = db.prepare("INSERT INTO channels (name) VALUES (?)").run(name);
      res.status(201).json({ channel: { id: result.lastInsertRowid, name } });
    } catch (error) {
      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({ error: "That channel already exists." });
      }
      throw error;
    }
  });
  app.get("/api/messages", requireUser, (req, res) => {
    const channelId = Number(req.query.channel);
    if (!Number.isSafeInteger(channelId) || channelId < 1) {
      return res.status(400).json({ error: "Choose a valid channel." });
    }
    const channel = db.prepare("SELECT id FROM channels WHERE id = ?").get(channelId);
    if (!channel) return res.status(404).json({ error: "Channel not found." });
    const messages = db.prepare(`
      SELECT messages.id, messages.channel_id AS channelId, messages.content,
             messages.created_at || 'Z' AS createdAt, users.id AS userId, users.username
      FROM messages JOIN users ON users.id = messages.user_id
      WHERE messages.channel_id = ? ORDER BY messages.id DESC LIMIT 100
    `).all(channelId).reverse();
    res.json({ messages });
  });
  app.post("/api/messages", requireUser, (req, res) => {
    const channelId = Number(req.body?.channelId);
    const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";
    if (!Number.isSafeInteger(channelId) || channelId < 1) {
      return res.status(400).json({ error: "Choose a valid channel." });
    }
    if (!content || content.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ error: `Messages must be 1–${MAX_MESSAGE_LENGTH} characters.` });
    }
    const channel = db.prepare("SELECT id FROM channels WHERE id = ?").get(channelId);
    if (!channel) return res.status(404).json({ error: "Channel not found." });
    const result = db.prepare("INSERT INTO messages (channel_id, user_id, content) VALUES (?, ?, ?)")
      .run(channelId, req.user.id, content);
    const message = {
      id: result.lastInsertRowid,
      channelId,
      content,
      createdAt: new Date().toISOString(),
      userId: req.user.id,
      username: req.user.username
    };
    io.to(`channel:${channelId}`).emit("message", message);
    res.status(201).json({ message });
  });

  io.use((socket, next) => {
    const user = userForToken(sessionFromCookie(socket.request.headers.cookie));
    if (!user) return next(new Error("Please sign in."));
    socket.data.user = user;
    next();
  });
  io.on("connection", (socket) => {
    socket.on("join-channel", (channelId, acknowledge) => {
      if (!Number.isSafeInteger(channelId) || !db.prepare("SELECT id FROM channels WHERE id = ?").get(channelId)) {
        if (typeof acknowledge === "function") acknowledge({ error: "Channel not found." });
        return;
      }
      for (const room of socket.rooms) {
        if (room.startsWith("channel:")) socket.leave(room);
      }
      socket.join(`channel:${channelId}`);
      if (typeof acknowledge === "function") acknowledge({ ok: true });
    });
  });

  app.use(express.static(path.join(__dirname, "..", "public"), { extensions: ["html"] }));
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Request body must be valid JSON." });
    }
    console.error(error);
    res.status(500).json({ error: "Something went wrong." });
  });

  return { app, server, io, db };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createServer();
  server.listen(port, "0.0.0.0", () => {
    console.log(`Guild is listening on http://localhost:${port}`);
  });
}

module.exports = { createServer };
