const fs = require("node:fs/promises");
const path = require("node:path");
const { app, BrowserWindow, ipcMain, shell } = require("electron");
const { URL } = require("node:url");

let setupWindow;
let activeServerUrl;

function normalizeServerUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a valid server address.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Use a server address that starts with http:// or https://.");
  }
  return url.toString();
}

async function savedServerUrl() {
  const configPath = path.join(app.getPath("userData"), "config.json");
  let config;
  try {
    config = JSON.parse(await fs.readFile(configPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  try {
    return normalizeServerUrl(config.serverUrl);
  } catch {
    return null;
  }
}

async function createAppWindow(serverUrl) {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 360,
    minHeight: 480,
    backgroundColor: "#111318",
    title: "Guild",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const origin = new URL(serverUrl).origin;
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== origin) event.preventDefault();
  });
  try {
    await window.loadURL(serverUrl);
  } catch (error) {
    window.destroy();
    throw error;
  }
}

function createSetupWindow() {
  setupWindow = new BrowserWindow({
    width: 520,
    height: 560,
    resizable: false,
    backgroundColor: "#111318",
    title: "Connect to Guild",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  setupWindow.loadFile(path.join(__dirname, "setup.html"));
  setupWindow.on("closed", () => {
    setupWindow = null;
  });
}

ipcMain.handle("guild:connect", async (event, value) => {
  if (!setupWindow || event.sender !== setupWindow.webContents) {
    throw new Error("Server setup is no longer available.");
  }
  const serverUrl = normalizeServerUrl(value);
  const configPath = path.join(app.getPath("userData"), "config.json");
  await fs.mkdir(path.dirname(configPath), { recursive: true });
  await fs.writeFile(configPath, JSON.stringify({ serverUrl }), { mode: 0o600 });
  const setup = setupWindow;
  await createAppWindow(serverUrl);
  activeServerUrl = serverUrl;
  setupWindow = null;
  setup.close();
});

app.whenReady().then(async () => {
  const serverUrl = process.env.GUILD_SERVER_URL
    ? normalizeServerUrl(process.env.GUILD_SERVER_URL)
    : await savedServerUrl();
  if (serverUrl) {
    activeServerUrl = serverUrl;
    try {
      await createAppWindow(serverUrl);
    } catch (error) {
      console.error(error);
      activeServerUrl = null;
      createSetupWindow();
    }
  } else {
    createSetupWindow();
  }
}).catch((error) => {
  console.error(error);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length > 0) return;
  if (activeServerUrl) createAppWindow(activeServerUrl);
  else createSetupWindow();
});
