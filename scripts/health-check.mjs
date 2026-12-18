#!/usr/bin/env node
// Health-check a running Guild server.
//
// Usage:
//   node scripts/health-check.mjs
//   BASE_URL=https://your-server.example node scripts/health-check.mjs
//
// Checks that the web client is served and that the API answers.
// Exit code 0 = healthy, 1 = a check failed.
//
// Website:  https://palmyflask.github.io/discord/
// Releases: https://github.com/palmyflask/discord/releases
// Owner:    Jayden Imel <palmyflask@outlook.com>

const base = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const timeoutMs = Number(process.env.HEALTH_TIMEOUT_MS || 10000);

async function check(label, url, accept) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    const ok = accept(response.status);
    console.log((ok ? 'OK    ' : 'FAIL  ') + label + ' — ' + response.status + ' ' + url);
    return ok;
  } catch (error) {
    console.log('FAIL  ' + label + ' — ' + error.message + ' ' + url);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

console.log('Guild health check for ' + base);

const results = [];
// The browser client / PWA shell.
results.push(await check('Web client', base + '/', (status) => status === 200));
// Signed-out /api/me must answer (401 is healthy: the API is up and
// correctly refusing an unauthenticated request).
results.push(await check('API', base + '/api/me', (status) => status === 200 || status === 401));

if (results.every(Boolean)) {
  console.log('Server is healthy.');
} else {
  console.error('Health check failed. Is the server running? Try: npm start');
  process.exit(1);
}
