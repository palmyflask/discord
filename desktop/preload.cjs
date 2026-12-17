const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("guildDesktop", {
  connect: (serverUrl) => ipcRenderer.invoke("guild:connect", serverUrl)
});
