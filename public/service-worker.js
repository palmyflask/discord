self.addEventListener("install", (event) => {
  event.waitUntil(caches.open("guild-shell-v1").then((cache) => cache.addAll(["/", "/styles.css", "/app.js", "/manifest.webmanifest", "/icon.svg"])));
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/socket.io/")) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
