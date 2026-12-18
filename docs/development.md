# Development

## Prerequisites

- Node.js 20 or newer (the server uses the built-in `node:sqlite` module)
- npm
- Git

## Run the server locally

```bash
git clone https://github.com/palmyflask/discord.git
cd discord
npm install
npm start
```

Then open http://localhost:3000, register an account, and start chatting.
The first account can create channels; later accounts join the same server.

Useful environment variables while developing:

```bash
PORT=3001 DATABASE_PATH=data/dev.sqlite npm start
```

See [`config/.env.example`](../config/.env.example) for all supported settings.

## Run the tests

```bash
npm test
```

Tests live in `test/` and use Node's built-in test runner. They start the
server against a temporary database, so they never touch your real data.

## Check the repository structure

```bash
node scripts/check-repo.mjs
```

This verifies that every top-level project folder exists and contains real
files, and prints a file count for each folder.

## Health-check a running server

```bash
BASE_URL=http://localhost:3000 node scripts/health-check.mjs
```

## Work on the desktop app

```bash
cd desktop
npm install
npm start
```

The desktop app asks for a Guild server URL on first run. Point it at your
local server (for example `http://localhost:3000`) while developing.

## Work on the website

The static site in `website/` is published to
https://palmyflask.github.io/discord/ by GitHub Pages. Edit the HTML, CSS,
and JavaScript there directly; there is no build step.

## Project layout

- `src/` — server code
- `public/` — browser client / PWA
- `desktop/` — Electron app
- `website/` — GitHub Pages site
- `docs/` — documentation
- `assets/` — brand assets
- `scripts/` — maintenance and check scripts
- `config/` — example configuration
- `test/` — automated tests
- `.github/` — workflows and templates

## Before opening a pull request

1. Run `npm test`.
2. Run `node scripts/check-repo.mjs`.
3. Keep runtime data (`data/`, `.env`, `node_modules/`) out of git.
4. Describe what changed and how you verified it.

Questions: Jayden Imel — palmyflask@outlook.com
