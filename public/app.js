const authView = document.querySelector("#auth");
const chatView = document.querySelector("#chat");
const authForm = document.querySelector("#auth-form");
const authError = document.querySelector("#auth-error");
const authSubmit = document.querySelector("#auth-submit");
const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");
const channelList = document.querySelector("#channel-list");
const messagesView = document.querySelector("#messages");
const messageInput = document.querySelector("#message-input");
const toastView = document.querySelector("#toast");
let authMode = "login";
let currentUser = null;
let currentChannel = null;
let socket = null;
let toastTimer;

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers }
  });
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Something went wrong.");
  return body;
}

function toast(message) {
  toastView.textContent = message;
  toastView.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastView.classList.remove("visible"), 3000);
}

function showAuth() {
  chatView.hidden = true;
  authView.hidden = false;
  socket?.disconnect();
  socket = null;
}

function formatTime(value) {
  const date = new Date(value);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
}

function addMessage(message) {
  if (document.querySelector(`[data-message-id="${message.id}"]`)) return;
  const article = document.createElement("article");
  article.className = "message";
  article.dataset.messageId = message.id;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = message.username[0].toUpperCase();
  const body = document.createElement("div");
  body.className = "message-body";
  const heading = document.createElement("div");
  heading.className = "message-heading";
  const name = document.createElement("strong");
  name.textContent = message.username;
  const time = document.createElement("time");
  time.dateTime = message.createdAt;
  time.textContent = formatTime(message.createdAt);
  heading.append(name, time);
  const content = document.createElement("p");
  content.textContent = message.content;
  body.append(heading, content);
  article.append(avatar, body);
  messagesView.append(article);
}

function renderChannelList(channels) {
  channelList.replaceChildren();
  for (const channel of channels) {
    const button = document.createElement("button");
    button.className = `channel-button${currentChannel?.id === channel.id ? " active" : ""}`;
    button.type = "button";
    button.innerHTML = "<span>#</span>";
    const text = document.createTextNode(channel.name);
    button.append(text);
    button.addEventListener("click", () => selectChannel(channel, channels));
    channelList.append(button);
  }
}

async function selectChannel(channel, channels) {
  currentChannel = channel;
  document.querySelector("#channel-title").textContent = channel.name;
  messageInput.placeholder = `Message #${channel.name}`;
  renderChannelList(channels);
  messagesView.replaceChildren();
  const welcome = document.createElement("div");
  welcome.className = "welcome";
  welcome.innerHTML = '<div class="welcome-icon">#</div>';
  const title = document.createElement("h3");
  title.textContent = `Welcome to #${channel.name}`;
  const description = document.createElement("p");
  description.textContent = "This is the beginning of this channel. Say hello!";
  welcome.append(title, description);
  messagesView.append(welcome);
  try {
    const { messages } = await request(`/api/messages?channel=${channel.id}`);
    if (currentChannel?.id === channel.id) messages.forEach(addMessage);
    socket?.emit("join-channel", channel.id);
  } catch (error) {
    toast(error.message);
  }
}

async function enterChat(user) {
  currentUser = user;
  document.querySelector("#current-user").textContent = user.username;
  document.querySelector("#avatar").textContent = user.username[0].toUpperCase();
  authView.hidden = true;
  chatView.hidden = false;
  try {
    const { channels } = await request("/api/channels");
    if (!channels.length) {
      toast("No channels yet. Create one to start chatting.");
      return;
    }
    socket = window.io({ reconnection: true });
    socket.on("message", (message) => {
      if (currentChannel?.id === message.channelId) addMessage(message);
    });
    socket.on("connect_error", () => toast("Live connection lost. Reconnecting…"));
    await selectChannel(channels[0], channels);
  } catch (error) {
    toast(error.message);
    showAuth();
  }
}

document.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    authMode = tab.dataset.mode;
    document.querySelectorAll(".auth-tab").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
    });
    authSubmit.textContent = authMode === "login" ? "Sign in" : "Create account";
    passwordInput.autocomplete = authMode === "login" ? "current-password" : "new-password";
    authError.textContent = "";
  });
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  authError.textContent = "";
  authSubmit.disabled = true;
  try {
    const result = await request(`/api/auth/${authMode === "login" ? "login" : "register"}`, {
      method: "POST",
      body: JSON.stringify({ username: usernameInput.value, password: passwordInput.value })
    });
    passwordInput.value = "";
    await enterChat(result.user);
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    authSubmit.disabled = false;
  }
});

document.querySelector("#message-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentChannel || !messageInput.value.trim()) return;
  const content = messageInput.value;
  messageInput.value = "";
  messageInput.style.height = "auto";
  try {
    await request("/api/messages", {
      method: "POST",
      body: JSON.stringify({ channelId: currentChannel.id, content })
    });
  } catch (error) {
    messageInput.value = content;
    toast(error.message);
  }
});

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.querySelector("#message-form").requestSubmit();
  }
});
messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 150)}px`;
});

document.querySelector("#add-channel").addEventListener("click", async () => {
  const name = window.prompt("Choose a channel name (letters, numbers, or hyphens):");
  if (!name) return;
  try {
    const { channel } = await request("/api/channels", { method: "POST", body: JSON.stringify({ name }) });
    const { channels } = await request("/api/channels");
    renderChannelList(channels);
    await selectChannel(channel, channels);
  } catch (error) {
    toast(error.message);
  }
});

document.querySelector("#logout").addEventListener("click", async () => {
  try {
    await request("/api/auth/logout", { method: "POST" });
    currentUser = null;
    currentChannel = null;
    showAuth();
  } catch (error) {
    toast(error.message);
  }
});

request("/api/me").then(({ user }) => enterChat(user)).catch(() => showAuth());

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service-worker.js").catch(() => {});
}
